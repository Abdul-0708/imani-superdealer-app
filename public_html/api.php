<?php
/* IMANI SUPERDEALER - JSON API (single router). All requests: api.php?action=... */
require __DIR__ . '/lib/db.php';
require __DIR__ . '/lib/helpers.php';

/* CSRF defence-in-depth: cookies are already SameSite=Lax; on top of that every
 * POST must carry a custom header that no cross-site form or "simple" request
 * can attach. The front-end api() helper always sends it. */
if ($_SERVER['REQUEST_METHOD'] === 'POST' &&
    (!isset($_SERVER['HTTP_X_REQUESTED_WITH']) || $_SERVER['HTTP_X_REQUESTED_WITH'] !== 'imani')) {
  fail('Bad request origin', 403);
}

$action = isset($_GET['action']) ? $_GET['action'] : '';

/*
 * FORCED PASSWORD CHANGE.
 *
 * An account still carrying the old shared setup password is a live account
 * anybody can sign into. Locking it out would strand the officer mid-month, so
 * instead it is allowed exactly one action - setting a new password - and
 * nothing else, whichever way the request arrives.
 */
if (!in_array($action, array('login', 'login_2fa', 'logout', 'health', 'me', 'change_password'), true)) {
  try {
    /* Decided ONCE at sign-in and carried in the server-side session. It used
     * to be recomputed here on every single request - and "is this the setup
     * password?" is a bcrypt comparison, which is deliberately slow: 134ms of
     * a 200ms request, about two thirds of every API call in the app, spent
     * re-answering a question that cannot change mid-session. The session is
     * server-side, so the flag is no more forgeable than the session itself. */
    /* current_user() FIRST: it is what starts the session. Reading
     * $_SESSION before that always saw an empty array, which short-circuited
     * the whole check and quietly switched this protection off. */
    $cu = current_user();
    if ($cu && !empty($_SESSION['must_change'])) {
      fail('Set your own password before using the app - the setup password is not private.', 403,
           array('mustChange' => true));
    }
  } catch (Exception $e) { /* never block on a lookup failure */ }
}

/* Turn the calendar over BEFORE anything is read. Doing it lazily inside
 * open_month() was not enough: a handler that queries month data first (the
 * months list did exactly that) would answer from the old month on the very
 * first request of a new one. Running it here means every handler in the
 * request sees the same, already-rolled state. Cheap after the first hit - one
 * indexed read that returns immediately once the month is current. */
try { maybe_roll_month(); } catch (Exception $e) { /* never block the request */ }

try {
  switch ($action) {

    /* ================= AUTH ================= */

    case 'login': {
      start_session();
      $username = strtolower(trim((string)bval('username')));
      $password = (string)bval('password');
      $st = db()->prepare('SELECT * FROM users WHERE username = ?');
      $st->execute(array($username));
      $u = $st->fetch();
      if ($u && (int)$u['locked_until'] > time()) fail('Account blocked after 5 failed attempts. Contact your admin for a new password.', 429);
      if (!$u || !(int)$u['active'] || !password_verify($password, $u['password_hash'])) {
        if ($u) {
          $f = (int)$u['failed'] + 1;
          /* 5 strikes -> blocked until an admin sets a new password (which clears the lock) */
          $lock = $f >= 5 ? time() + 86400 * 3650 : 0;
          db()->prepare('UPDATE users SET failed = ?, locked_until = ? WHERE id = ?')->execute(array($f, $lock, $u['id']));
          if ($lock) fail('Account blocked after 5 failed attempts. Contact your admin for a new password.', 429);
          /* No attempt counter here: it only ever appeared for a username
           * that EXISTS, which turned the login into a free "is this a real
           * account?" oracle. Both branches now say the same thing. */
        }
        fail('Invalid username or password', 401);
      }
      db()->prepare('UPDATE users SET failed = 0, locked_until = 0 WHERE id = ?')->execute(array($u['id']));
      session_regenerate_id(true);
      /* 2FA: password OK but a TOTP secret is set -> park as PENDING, no access
       * until login_2fa verifies the 6-digit code. */
      if (isset($u['totp_secret']) && $u['totp_secret'] !== '') {
        $_SESSION['pending_uid'] = (int)$u['id'];
        $_SESSION['pending_at'] = time();
        $_SESSION['pending_tries'] = 0;
        respond(array('need2fa' => true));
      }
      $_SESSION['uid'] = (int)$u['id'];
      $_SESSION['auth_at'] = time(); /* absolute 12h session lifetime */
      /* answered once, here, while the hash is already in hand */
      $_SESSION['must_change'] = password_is_default($u['password_hash']) ? 1 : 0;
      audit($u['id'], 'login', $u['username']);
      respond(array(
        'user' => array('id'=>(int)$u['id'], 'username'=>$u['username'], 'role'=>$u['role'], 'name'=>$u['name'], 'specialty'=>isset($u['specialty'])?$u['specialty']:'', 'specialty'=>isset($u['specialty'])?$u['specialty']:''),
        'perms' => perms_for_role($u['role']),
        'serverVersion' => APP_VERSION,
        /* still on the shared setup password - he must replace it first */
        'mustChange' => !empty($_SESSION['must_change']),
      ));
    }

    /* Second login step when 2FA is on: 6-digit authenticator code. */
    case 'login_2fa': {
      start_session();
      if (empty($_SESSION['pending_uid']) || time() - (int)$_SESSION['pending_at'] > 300) {
        fail('Sign in again', 401);
      }
      if ((int)$_SESSION['pending_tries'] >= 6) {
        unset($_SESSION['pending_uid'], $_SESSION['pending_at'], $_SESSION['pending_tries']);
        fail('Too many wrong codes - sign in again', 429);
      }
      $st = db()->prepare('SELECT * FROM users WHERE id = ? AND active = 1');
      $st->execute(array($_SESSION['pending_uid']));
      $u = $st->fetch();
      if (!$u) fail('Sign in again', 401);
      if (!totp_verify($u['totp_secret'], bval('code'))) {
        $_SESSION['pending_tries'] = (int)$_SESSION['pending_tries'] + 1;
        fail('Wrong code - open your authenticator app and try again', 401);
      }
      unset($_SESSION['pending_uid'], $_SESSION['pending_at'], $_SESSION['pending_tries']);
      session_regenerate_id(true);
      $_SESSION['uid'] = (int)$u['id'];
      $_SESSION['auth_at'] = time();
      audit($u['id'], 'login_2fa', $u['username']);
      respond(array(
        'user' => array('id'=>(int)$u['id'], 'username'=>$u['username'], 'role'=>$u['role'], 'name'=>$u['name'], 'specialty'=>isset($u['specialty'])?$u['specialty']:'', 'specialty'=>isset($u['specialty'])?$u['specialty']:''),
        'perms' => perms_for_role($u['role']),
        'serverVersion' => APP_VERSION,
      ));
    }

    case 'logout': {
      start_session();
      $_SESSION = array();
      session_destroy();
      respond(array('ok' => true));
    }

    case 'me': {
      $u = require_auth();
      respond(array(
        'user' => array('id'=>(int)$u['id'], 'username'=>$u['username'], 'role'=>$u['role'], 'name'=>$u['name'], 'specialty'=>isset($u['specialty'])?$u['specialty']:'',
                        'totp_on' => (isset($u['totp_secret']) && $u['totp_secret'] !== '')),
        'perms' => perms_for_role($u['role']),
        'serverVersion' => APP_VERSION,
        'mustChange' => !empty($_SESSION['must_change']),
        'accelClaimsOpen' => accel_claims_open(),
      ));
    }

    /* ---- TOTP 2FA management (superadmin secures his own account) ---- */

    case 'totp_setup': {
      $u = require_auth();
      if ($u['role'] !== 'superadmin') fail('2FA is for super admin accounts', 403);
      $secret = totp_secret_new();
      $_SESSION['totp_new'] = $secret; /* not saved until a code proves the scan worked */
      $uri = 'otpauth://totp/IMANI:' . rawurlencode($u['username']) .
             '?secret=' . $secret . '&issuer=IMANI%20SUPERDEALER&digits=6&period=30';
      respond(array('secret' => $secret, 'uri' => $uri));
    }

    case 'totp_enable': {
      $u = require_auth();
      if ($u['role'] !== 'superadmin') fail('2FA is for super admin accounts', 403);
      if (empty($_SESSION['totp_new'])) fail('Start setup again');
      if (!totp_verify($_SESSION['totp_new'], bval('code'))) fail('Wrong code - scan the QR and type the current 6 digits');
      db()->prepare('UPDATE users SET totp_secret = ? WHERE id = ?')->execute(array($_SESSION['totp_new'], $u['id']));
      unset($_SESSION['totp_new']);
      audit($u['id'], 'totp_enable', $u['username']);
      respond(array('ok' => true));
    }

    case 'totp_disable': {
      $u = require_auth();
      if ($u['role'] !== 'superadmin') fail('2FA is for super admin accounts', 403);
      if (!totp_verify($u['totp_secret'], bval('code'))) fail('Wrong code - 2FA stays on');
      db()->prepare('UPDATE users SET totp_secret = "" WHERE id = ?')->execute(array($u['id']));
      audit($u['id'], 'totp_disable', $u['username']);
      respond(array('ok' => true));
    }

    case 'change_password': {
      $u = require_auth();
      if (!password_verify((string)bval('current'), $u['password_hash'])) fail('Current password is incorrect');
      $new = (string)bval('new');
      if (strlen($new) < 8) fail('New password must be at least 8 characters');
      if ($new === 'imani123') fail('That is the shared setup password - choose your own');
      db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute(array(password_hash($new, PASSWORD_BCRYPT), $u['id']));
      $_SESSION['must_change'] = 0;   /* he has just fixed it */
      audit($u['id'], 'password_change', $u['username']);
      respond(array('ok' => true));
    }

    /* ================= ADMIN: roles, users, permissions ================= */

    case 'admin_meta': {
      $u = require_auth(); require_perm($u, 'admin', 'v');
      $roles = db()->query('SELECT name, builtin FROM roles ORDER BY builtin DESC, name')->fetchAll();
      respond(array('modules' => modules_meta(), 'roles' => $roles));
    }

    case 'admin_perms': {
      $u = require_auth(); require_perm($u, 'admin', 'v');
      $out = array();
      foreach (db()->query('SELECT name FROM roles')->fetchAll() as $r) {
        if ($r['name'] === 'superadmin') continue;
        $out[$r['name']] = perms_for_role($r['name']);
      }
      respond($out);
    }

    case 'admin_perms_save': {
      $u = require_auth(); require_perm($u, 'admin', 'e');
      $matrix = bval('matrix', array());
      if (!is_array($matrix)) fail('matrix required');
      $up = db()->prepare('INSERT INTO permissions (role, module, v, e, d) VALUES (?,?,?,?,?)
                           ON DUPLICATE KEY UPDATE v=VALUES(v), e=VALUES(e), d=VALUES(d)');
      $moduleKeys = array_map(function ($m) { return $m['key']; }, modules_meta());
      $mayGrantAdmin = ($u['role'] === 'superadmin');
      foreach ($matrix as $role => $mods) {
        if ($role === 'superadmin' || !is_array($mods)) continue;
        foreach ($mods as $mod => $lvl) {
          if (!in_array($mod, $moduleKeys, true)) continue;
          /*
           * Handing the Admin module to another role hands over this very
           * screen - and with it every account. Only a super admin may widen
           * that circle.
           *
           * The screen posts the WHOLE matrix on every save, so an unchanged
           * Admin cell is not an attempt at anything and must pass quietly.
           * A cell that actually DIFFERS is refused out loud - silently
           * dropping it would tell the admin his change was saved when it was
           * not, which is how a security control becomes a lie.
           */
          if ($mod === 'admin' && !$mayGrantAdmin) {
            $cur = perms_for_role($role);
            $same = (!empty($lvl['v']) == !empty($cur['admin']['v']))
                 && (!empty($lvl['e']) == !empty($cur['admin']['e']))
                 && (!empty($lvl['d']) == !empty($cur['admin']['d']));
            if ($same) continue;
            fail('Only a Super Admin can change who holds Admin access', 403);
          }
          $up->execute(array($role, $mod, !empty($lvl['v'])?1:0, !empty($lvl['e'])?1:0, !empty($lvl['d'])?1:0));
        }
      }
      audit($u['id'], 'permissions_update', 'matrix saved');
      respond(array('ok' => true));
    }

    case 'admin_role_add': {
      $u = require_auth(); require_perm($u, 'admin', 'e');
      $name = preg_replace('/[^a-z0-9_]/', '', strtolower(trim((string)bval('name'))));
      if ($name === '' || strlen($name) > 32) fail('Role name: lowercase letters/numbers, max 32 chars');
      if (in_array($name, array('superadmin'), true)) fail('Reserved role name');
      db()->prepare('INSERT IGNORE INTO roles (name, builtin) VALUES (?,0)')->execute(array($name));
      audit($u['id'], 'role_add', $name);
      respond(array('ok' => true, 'name' => $name));
    }

    case 'admin_users': {
      $u = require_auth(); require_perm($u, 'admin', 'v');
      $rows = db()->query('SELECT id, username, role, name, station, active, specialty FROM users ORDER BY id')->fetchAll();
      respond($rows);
    }

    case 'admin_user_add': {
      $u = require_auth(); require_perm($u, 'admin', 'e');
      $username = strtolower(trim((string)bval('username')));
      $name = trim((string)bval('name'));
      $role = trim((string)bval('role'));
      $password = (string)bval('password');
      if ($username === '' || $name === '') fail('Username and full name are required');
      if (strlen($password) < 8) fail('Password must be at least 8 characters');
      $roleOk = db()->prepare('SELECT 1 FROM roles WHERE name = ?');
      $roleOk->execute(array($role));
      if (!$roleOk->fetch()) fail('Unknown role: ' . $role);
      require_can_grant_role($u, $role);
      try {
        db()->prepare('INSERT INTO users (username, role, name, station, password_hash) VALUES (?,?,?,?,?)')
            ->execute(array($username, $role, $name, trim((string)bval('station')), password_hash($password, PASSWORD_BCRYPT)));
      } catch (Exception $e) { fail('That username already exists', 409); }
      audit($u['id'], 'user_add', $username . ' (' . $role . ')');
      respond(array('ok' => true));
    }

    case 'admin_user_update': {
      $u = require_auth(); require_perm($u, 'admin', 'e');
      $id = (int)bval('id');
      $st = db()->prepare('SELECT * FROM users WHERE id = ?');
      $st->execute(array($id));
      $target = $st->fetch();
      if (!$target) fail('User not found', 404);
      $b = body();
      /* You may not act on an account above your own level - and that covers
       * the PASSWORD, which is how the old "cannot demote a Super Admin" guard
       * was walked around: reset it and sign in as him instead. */
      require_can_manage_user($u, $target);
      require_not_self_privilege($u, $target, $b);
      if ($target['role'] === 'superadmin') {
        if ((isset($b['active']) && !$b['active']) || (isset($b['role']) && $b['role'] !== 'superadmin')) fail('Cannot demote or disable a Super Admin');
      }
      $sets = array(); $vals = array();
      foreach (array('name','station') as $f) if (isset($b[$f]) && $b[$f] !== '') { $sets[] = "$f = ?"; $vals[] = trim((string)$b[$f]); }
      if (isset($b['role']) && $b['role'] !== '') {
        $rk = db()->prepare('SELECT 1 FROM roles WHERE name = ?'); $rk->execute(array($b['role']));
        if (!$rk->fetch()) fail('Unknown role');
        require_can_grant_role($u, (string)$b['role']);   /* no promoting above yourself */
        $sets[] = 'role = ?'; $vals[] = $b['role'];
      }
      if (isset($b['active'])) { $sets[] = 'active = ?'; $vals[] = $b['active'] ? 1 : 0; }
      if (isset($b['specialty'])) {
        if (!in_array($b['specialty'], array('', 'activeness'), true)) fail('Unknown specialty');
        $sets[] = 'specialty = ?'; $vals[] = $b['specialty'];
      }
      if (!empty($b['password'])) {
        if (strlen((string)$b['password']) < 8) fail('Password must be at least 8 characters');
        /* the whole point of v1.47.0 was to retire this one - it cannot come
         * back through the admin screen */
        if ((string)$b['password'] === 'imani123') fail('That is the old shared setup password - set a real one');
        $sets[] = 'password_hash = ?'; $vals[] = password_hash((string)$b['password'], PASSWORD_BCRYPT);
        $sets[] = 'failed = 0'; $sets[] = 'locked_until = 0';
      }
      if ($sets) {
        $vals[] = $id;
        db()->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
      }
      audit($u['id'], 'user_update', $target['username']);
      respond(array('ok' => true));
    }

    case 'admin_user_delete': {
      $u = require_auth(); require_perm($u, 'admin', 'd');
      $id = (int)bval('id');
      $st = db()->prepare('SELECT * FROM users WHERE id = ?');
      $st->execute(array($id));
      $target = $st->fetch();
      if (!$target) fail('User not found', 404);
      require_can_manage_user($u, $target);
      if ($target['role'] === 'superadmin') fail('Cannot delete a Super Admin account');
      if ((int)$target['id'] === (int)$u['id']) fail('You cannot delete your own account');
      db()->prepare('DELETE FROM users WHERE id = ?')->execute(array($id));
      audit($u['id'], 'user_delete', $target['username']);
      respond(array('ok' => true));
    }

    case 'admin_audit': {
      $u = require_auth(); require_perm($u, 'admin', 'v');
      $rows = db()->query('SELECT a.at, a.action, a.detail, u.username AS who
                           FROM audit a LEFT JOIN users u ON u.id = a.user_id
                           ORDER BY a.id DESC LIMIT 100')->fetchAll();
      respond($rows);
    }

    /* ================= MONTHS ================= */

    case 'months': {
      $u = require_auth();
      $rows = db()->query('SELECT month, status FROM months ORDER BY month DESC LIMIT 18')->fetchAll();
      respond(array('open' => open_month(), 'months' => array_reverse($rows)));
    }

    case 'month_open': {
      $u = require_auth(); require_perm($u, 'commission', 'e');
      $cur = open_month();
      $next = next_month($cur);
      db()->prepare('UPDATE months SET status = "AWAITING" WHERE month = ? AND status = "OPEN"')->execute(array($cur));
      db()->prepare('INSERT INTO months (month, status) VALUES (?, "OPEN")
                     ON DUPLICATE KEY UPDATE status = "OPEN"')->execute(array($next));
      audit($u['id'], 'month_open', $next . ' (prev ' . $cur . ' awaiting commission)');
      respond(array('ok' => true, 'opened' => $next, 'awaiting' => $cur));
    }

    case 'month_close': {
      $u = require_auth(); require_perm($u, 'commission', 'e');
      $month = (string)bval('month');
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Provide month as YYYY-MM');
      $status = month_status($month);
      if ($status === 'CLOSED') fail('Month is already closed');
      $ck = db()->prepare('SELECT 1 FROM commission_calc WHERE month = ?');
      $ck->execute(array($month));
      if (!$ck->fetch()) fail('Upload the final commission file and Calculate & Save before closing ' . $month);

      db()->prepare('INSERT INTO months (month, status, closed_at) VALUES (?, "CLOSED", NOW())
                     ON DUPLICATE KEY UPDATE status = "CLOSED", closed_at = NOW()')->execute(array($month));

      /* Carry-forward: served agents become next month's PRIORITY base per BDO. */
      $next = next_month($month);
      db()->prepare('INSERT IGNORE INTO months (month, status) VALUES (?, "OPEN")')->execute(array($next));
      $served = db()->prepare('SELECT DISTINCT bdo, agent_id FROM service_history WHERE month = ? AND served_status = "SERVED"');
      $served->execute(array($month));
      $ins = db()->prepare('INSERT IGNORE INTO base (month, bdo, agent_id, kind) VALUES (?,?,?, "priority")');
      $n = 0;
      foreach ($served->fetchAll() as $r) { $ins->execute(array($next, $r['bdo'], $r['agent_id'])); $n++; }
      audit($u['id'], 'month_close', $month . ' closed; ' . $n . ' priority agents -> ' . $next);
      respond(array('ok' => true, 'closed' => $month, 'carried' => $n, 'next' => $next));
    }

    /* ================= DASHBOARD ================= */

    case 'dashboard': {
      $u = require_auth(); require_perm($u, 'dashboard', 'v');
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();

      $visible = setting_get('dashboard_kpis', 'serving,float,visits,apk,activeness,accel');

      /* SA-station breakdown rides inside the month snapshot (from the file).
       * The OM picks a station; the KPI cards AND the target attainment then
       * both read THAT station alone, against the targets typed for it. */
      $snap = json_decode(setting_get('month_stats_' . $month, '{}'), true);
      $byStation = isset($snap['_stations']) && is_array($snap['_stations']) ? $snap['_stations'] : array();
      $stations = perf_stations_filter(array_keys($byStation), $month);
      sort($stations);
      /* the OM's stored choice governs; an explicit ?station= still wins for
       * one-off inspection without changing what everyone else sees */
      $station = isset($_GET['station']) ? strtoupper(trim((string)$_GET['station'])) : station_scope($u);
      $stationStats = ($station !== '' && isset($byStation[$station])) ? $byStation[$station] : null;

      $oa = office_attainment($month, $station);

      if ($station !== '') {
        $tq = db()->prepare('SELECT COUNT(*) c FROM agents WHERE station = ?');
        $tq->execute(array($station));
        $tot = (int)$tq->fetch()['c'];
      } else {
        $tot = (int)db()->query('SELECT COUNT(*) c FROM agents')->fetch()['c'];
      }

      respond(array(
        'month' => $month, 'status' => month_status($month), 'openMonth' => open_month(),
        /* months the calendar rolled past that still owe their final file - the
         * OM must upload those to settle the achievement and commission */
        'awaiting' => array_map(function ($r) { return $r['month']; },
            db()->query('SELECT month FROM months WHERE status = "AWAITING" ORDER BY month DESC LIMIT 6')->fetchAll()),
        'totalAgents' => $tot, 'attainment' => $oa['attainment'], 'achievement' => $oa['achievement'],
        'weighted' => $oa['weighted'], 'fromUpload' => $oa['fromUpload'],
        'waked' => $oa['waked'], 'lost' => $oa['lost'],
        'stations' => $stations, 'station' => $station, 'stationStats' => $stationStats,
        'targetsFrom' => $oa['targetsFrom'],
        'visibleKpis' => $visible, 'apkRequired' => setting_get('apk_required_version', '2.0'),
        /* the rule that applies to THIS user - an officer the OM singled out
         * must see his own, not the office default */
        'serveReceipt' => receipt_rule_for($u['username'], 'serve'),
        'wakeReceipt' => receipt_rule_for($u['username'], 'wake'),
        'officeServeReceipt' => setting_get('serve_receipt', 'optional'),
        /* the office notice - shown at the top of every dashboard */
        'notice' => json_decode(setting_get('office_notice', ''), true),
        /* so his own app knows before he taps, rather than after a 403 */
        'mayTakePartner' => is_manager($u) || partner_claim_allowed($u['username']),
        'officeWakeReceipt' => setting_get('wake_receipt', 'photo'),
      ));
    }

    /*
     * The OM picks the region ONCE and every screen obeys it. Stored, not held
     * in the page, so the agent list, flags, live board and targets can never
     * disagree with the dashboard about which station is being worked.
     */
    case 'view_station_set': {
      $u = require_auth(); require_manager($u);
      $s = strtoupper(trim((string)bval('station')));
      if (strlen($s) > 32) fail('Station name too long');
      setting_set('view_station', $s);
      audit($u['id'], 'view_station', $s === '' ? 'ALL stations' : $s);
      respond(array('ok' => true, 'station' => $s));
    }

    /* OM chooses which KPIs show on everyone's dashboard + the required APK version. */
    case 'dashboard_settings_save': {
      $u = require_auth(); require_perm($u, 'dashboard', 'e');
      $kpis = bval('kpis', array());
      $valid = array_keys(office_kpi_defs());
      $chosen = array();
      foreach ((array)$kpis as $k) if (in_array($k, $valid, true)) $chosen[] = $k;
      if (!count($chosen)) fail('Choose at least one KPI to display');
      setting_set('dashboard_kpis', implode(',', $chosen));
      $apkV = trim((string)bval('apkVersion'));
      if ($apkV !== '') {
        if (!preg_match('/^\d+(\.\d+)?$/', $apkV)) fail('APK version must be a number like 2.0');
        setting_set('apk_required_version', $apkV);
      }
      /* Serving receipts: 'required' = a BDO cannot mark SERVED without a
       * receipt photo; 'optional' = he may attach one. */
      $sr = (string)bval('serveReceipt');
      if ($sr === 'required' || $sr === 'optional') setting_set('serve_receipt', $sr);
      $wr = (string)bval('wakeReceipt');
      if ($wr === 'photo' || $wr === 'photo_or_note') setting_set('wake_receipt', $wr);
      audit($u['id'], 'dashboard_settings', implode(',', $chosen) . ' apk>=' . $apkV . ' receipt=' . $sr);
      respond(array('ok' => true));
    }

    /*
     * Inactive agents panel (visible to every BDO and management):
     *   all  = every agent reading INACTIVE in the current month's file
     *   lost = the subset who were ACTIVE the previous month (rescue first!)
     */
    case 'inactive_agents': {
      $u = require_auth();
      if (!can($u, 'agents', 'v') && !can($u, 'mybase', 'v')) fail('No access', 403);
      $month = open_month();
      /* No placeholder in this statement - passing $month made PDO throw
       * "invalid parameter number" on every call, which the router turned into
       * a generic database error and the panel swallowed. The sleeping-agent
       * list has been coming back empty ever since. */
      $st = db()->prepare('SELECT id, acc, name, phone, branch, station, physical_location, act_prev
                           FROM agents WHERE act_current = "INACTIVE"
                           ORDER BY station, (act_prev = "ACTIVE") DESC, name LIMIT 500');
      $st->execute();
      $all = $st->fetchAll();
      $lost = array_values(array_filter($all, function ($a) { return $a['act_prev'] === 'ACTIVE'; }));
      respond(array('month' => $month, 'all' => $all, 'lost' => $lost,
                    'counts' => array('all' => count($all), 'lost' => count($lost))));
    }

    /* ================= AGENTS ================= */

    /*
     * Agent list. Full details for roles with the `agents` permission (OM/MD).
     * BDOs (mybase permission) also get the WHOLE uploaded list - but with a
     * restricted column set: account, name, phone, branch, physical location
     * and the month's KPI status. Everything else is stripped server-side.
     */
    case 'agents': {
      $u = require_auth();
      $full = can($u, 'agents', 'v');
      if (!$full && !can($u, 'mybase', 'v')) fail('No access', 403);
      $search = trim((string)($_GET['search'] ?? ''));
      $page = max(1, (int)($_GET['page'] ?? 1));
      $limit = (int)($_GET['per'] ?? 50);
      if (!in_array($limit, array(20, 50, 100), true)) $limit = 50;
      $off = ($page - 1) * $limit;
      $month = open_month();
      $conds = array(); $vals = array();
      /* targeted search: the user picks WHICH column to search */
      $field = (string)($_GET['field'] ?? '');
      $colMap = array('acc' => 'acc', 'name' => 'name', 'phone' => 'phone', 'branch' => 'branch', 'location' => 'physical_location');
      if ($search !== '') {
        if (isset($colMap[$field])) {
          $conds[] = $colMap[$field] . ' LIKE ?';
          $vals[] = ($field === 'acc' || $field === 'phone') ? $search . '%' : '%' . $search . '%';
        } elseif (preg_match('/^\d+$/', $search)) {
          /* digits = account/phone lookup; prefix match uses the indexes (fast) */
          $conds[] = '(acc LIKE ? OR phone LIKE ?)';
          $vals[] = $search . '%'; $vals[] = $search . '%';
        } else {
          /* text: names/branches anywhere + account prefix (accounts can be alphanumeric) */
          $conds[] = '(name LIKE ? OR branch LIKE ? OR acc LIKE ?)';
          $s = '%' . $search . '%'; $vals[] = $s; $vals[] = $s; $vals[] = $search . '%';
        }
      }
      /* KPI status filters: Served / Visit / APK from this month's ledger,
       * Active from the real status - so "show me the NOT served" is one tap */
      foreach (array('fserved' => 'served', 'fvisit' => 'visit', 'fapk' => 'apk') as $p => $kk) {
        $v = (string)($_GET[$p] ?? '');
        if ($v === 'yes' || $v === 'no') {
          $conds[] = ($v === 'yes' ? '' : 'NOT ') .
            "EXISTS (SELECT 1 FROM agent_month_kpi k WHERE k.agent_id = agents.id AND k.month = ? AND k.kpi = '$kk')";
          $vals[] = $month;
        }
      }
      $fa = (string)($_GET['factive'] ?? '');
      if ($fa === 'active') { $conds[] = 'act_current = "ACTIVE"'; }
      elseif ($fa === 'inactive') { $conds[] = 'act_current = "INACTIVE"'; }
      elseif ($fa === 'none') { $conds[] = 'act_current = ""'; }

      /* Region: a field user is pinned to the home station; management follows
       * the one station choice the OM made, which now governs this list too.
       * Agents with a blank station stay visible - a missing cell in the file
       * must not hide an agent from the man who has to serve him. */
      $scope = station_scope($u);
      if ($scope !== '') { $conds[] = '(station = ? OR station = "")'; $vals[] = $scope; }
      /* a station no longer worked (MANYARA) is not on the list at all */
      $exw = perf_station_sql('agents', $month);
      if ($exw !== '') $conds[] = preg_replace('/^\s*AND\s+/', '', $exw);

      /* High-earner band filter (A..E, or F = not on the commission list). */
      $fband = strtoupper(trim((string)($_GET['fband'] ?? '')));
      if (preg_match('/^[A-E]$/', $fband)) {
        $lo = array('A' => 2000000, 'B' => 1000000, 'C' => 500000, 'D' => 100000, 'E' => 50000);
        $hi = array('A' => null, 'B' => 2000000, 'C' => 1000000, 'D' => 500000, 'E' => 100000);
        $c = 'EXISTS (SELECT 1 FROM high_earners h WHERE h.acc = agents.acc AND h.commission > ?';
        $vals[] = $lo[$fband];
        if ($hi[$fband] !== null) { $c .= ' AND h.commission <= ?'; $vals[] = $hi[$fband]; }
        $conds[] = $c . ')';
      } elseif ($fband === 'F') {
        $conds[] = 'NOT EXISTS (SELECT 1 FROM high_earners h WHERE h.acc = agents.acc)';
      }

      /* TRANSACTION ACCELERATION: what is left of his Withdraw Target this
       * month - the same reading accel_map() gives, as one SQL expression so
       * the list can filter and sort on it across pages. NULL = no target.
       * $month comes from open_month(), always YYYY-MM, so quoting is safe. */
      $qm = db()->quote($month);
      /* the current performance file only, as accel_map() reads it */
      $luL = latest_perf_upload($month);
      $luId = $luL ? (int)$luL['id'] : 0;
      $accelLeft = "COALESCE((SELECT GREATEST(s.wd_target - s.wd_txn, 0) FROM service_history s
                              WHERE s.agent_id = agents.id AND s.upload_id = $luId AND s.wd_target > 0
                              ORDER BY s.id DESC LIMIT 1),
                             IF(agents.wd_target_month = $qm AND agents.wd_target_base > 0, agents.wd_target_base, NULL))";
      $order = 'name';
      $fac = (string)($_GET['faccel'] ?? '');
      if ($fac === 'short') { $conds[] = "$accelLeft > 0"; $order = "$accelLeft ASC, name"; }
      elseif ($fac === 'done') { $conds[] = "$accelLeft = 0"; }
      elseif ($fac === 'target') { $conds[] = "$accelLeft IS NOT NULL"; $order = "$accelLeft = 0, $accelLeft ASC, name"; }

      $where = count($conds) ? 'WHERE ' . implode(' AND ', $conds) : '';
      $tot = db()->prepare("SELECT COUNT(*) c FROM agents $where");
      $tot->execute($vals);
      $total = (int)$tot->fetch()['c'];
      $st = db()->prepare("SELECT * FROM agents $where ORDER BY $order LIMIT $limit OFFSET $off");
      $st->execute($vals);
      $rows = $st->fetchAll();

      /* Current-month KPI status for the page's agents (who did what + source). */
      $kpiMap = array(); $lastTx = array(); $wr = array(); $inFile = array();
      if ($rows) {
        $ids = array_map(function ($r) { return (int)$r['id']; }, $rows);
        $in = implode(',', array_fill(0, count($ids), '?'));
        $kq = db()->prepare("SELECT k.agent_id, k.kpi, k.bdo, k.source, k.proof, k.proof_note, k.at, u.label AS up_label, u.at AS up_at
                             FROM agent_month_kpi k LEFT JOIN uploads u ON u.id = k.upload_id
                             WHERE k.month = ? AND k.agent_id IN ($in)");
        $kq->execute(array_merge(array($month), $ids));
        foreach ($kq->fetchAll() as $r) $kpiMap[$r['agent_id']][$r['kpi']] = mark_provenance($r);
        /* A KPI the file did not back is FLAGGED, not undone. The mark keeps
         * standing on the list; the chip just carries the query and the BDO's
         * answer to it, so nobody reads a flagged agent as "nothing was done". */
        $fq2 = db()->prepare("SELECT agent_id, kpi, bdo_response FROM flags WHERE month = ? AND agent_id IN ($in)");
        $fq2->execute(array_merge(array($month), $ids));
        foreach ($fq2->fetchAll() as $r) {
          if (isset($kpiMap[$r['agent_id']][$r['kpi']])) {
            $kpiMap[$r['agent_id']][$r['kpi']]['flag'] = $r['bdo_response'] !== '' ? $r['bdo_response'] : 'OPEN';
          }
        }
        $tq2 = db()->prepare("SELECT agent_id, MAX(NULLIF(date,'')) d FROM service_history WHERE agent_id IN ($in) GROUP BY agent_id");
        $tq2->execute($ids);
        foreach ($tq2->fetchAll() as $r) $lastTx[$r['agent_id']] = (string)$r['d'];
        /* Has a performance file covered this agent THIS month yet? Until one
         * does, his activeness is the state carried over from the month that
         * ended - true, but not yet re-confirmed by the office. */
        $ifq = db()->prepare("SELECT DISTINCT agent_id FROM service_history
                              WHERE month = ? AND source <> 'bdo' AND agent_id IN ($in)");
        $ifq->execute(array_merge(array($month), $ids));
        foreach ($ifq->fetchAll() as $r) $inFile[$r['agent_id']] = true;
        $wq = db()->prepare("SELECT agent_id, bdo FROM wont_return WHERE agent_id IN ($in)");
        $wq->execute($ids);
        foreach ($wq->fetchAll() as $r) $wr[$r['agent_id']] = $r['bdo'];
      }
      $accel = $rows ? accel_map($month, $ids) : array();
      $claims = $rows ? accel_claim_map($month, $ids) : array();

      $items = array();
      foreach ($rows as $r) {
        $id = (int)$r['id'];
        $base = array(
          'accel' => isset($accel[$id]) ? $accel[$id] : null,
          'accelClaim' => isset($claims[$id]) ? $claims[$id] : null,
          'id' => $id, 'acc' => $r['acc'], 'name' => $r['name'], 'phone' => $r['phone'],
          'branch' => $r['branch'], 'physical_location' => $r['physical_location'],
          'locBy' => (string)$r['loc_by'], 'locByName' => loc_by_name($r['loc_by']), 'locAt' => (string)$r['loc_at'],
          'kpi' => isset($kpiMap[$id]) ? $kpiMap[$id] : new stdClass(),
          'actStatus' => strtoupper((string)$r['act_current']),
          'actPrev' => strtoupper((string)$r['act_prev']),
          /* false = the status is carried from last month, no file has spoken yet */
          /* this month's base file counts too - its status is not carried */
          'actFromFile' => isset($inFile[$id]) || (string)$r['act_base_month'] === $month,
          'lastTx' => isset($lastTx[$id]) ? $lastTx[$id] : '',
          'wontReturn' => isset($wr[$id]),
          'band' => he_band($r['acc']), /* LIST A..E, or F when not on the list */
          'station' => (string)$r['station'],
        );
        if ($full) $base['partner'] = (int)$r['partner'];
        $items[] = $base;
      }
      respond(array('items' => $items, 'total' => $total, 'page' => $page,
                    'pages' => max(1, (int)ceil($total / $limit)),
                    'restricted' => !$full, 'month' => $month, 'monthStatus' => month_status($month),
                    'activeKpis' => kpi_marks_active($month),
                    'accelClaimsOpen' => accel_claims_open(),
                    'scope' => $scope));
    }

    /* ================= BDO BASE + SERVE ================= */

    case 'base': {
      $u = require_auth();
      $bdo = strtolower(trim((string)($_GET['bdo'] ?? '')));
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      if (can($u, 'mybase', 'v') && !can($u, 'agents', 'v')) $bdo = $u['username']; // BDO: own base only
      elseif (!can($u, 'agents', 'v')) fail('No access', 403);
      if ($bdo === '') $bdo = $u['username'];

      $st = db()->prepare('SELECT b.agent_id, b.kind FROM base b WHERE b.month = ? AND b.bdo = ?');
      $st->execute(array($month, $bdo));
      $prio = array(); $uploaded = array();
      foreach ($st->fetchAll() as $r) { if ($r['kind'] === 'priority') $prio[$r['agent_id']] = true; else $uploaded[$r['agent_id']] = true; }

      /* MY AGENT BASE = his round for the month:
       *   - the agents CARRIED from last month (his priority round), plus
       *   - anyone he has served this month, plus
       *   - agents he recruited or an upload put under him.
       * He opens the 1st with his own men already listed and works down them,
       * rather than an empty page he has to rebuild from the Agents tab. The
       * KPI chips are month-scoped, so everyone still starts the month at zero.
       */
      /*
       * HIS ROUND IS HIS BRANCHES - nothing else.
       *
       * The branch is the operating model now, so one thing decides membership:
       * the agent's branch is assigned to him. What used to be added on top -
       * every agent he served this month that had a location captured, plus
       * whatever an upload had filed under him - put agents from other men's
       * streets in his round and counted them in his denominator.
       *
       * The agents' own physical locations are untouched by any of this: each
       * agent keeps the location captured for him, and a branch agent with no
       * location yet is still his to go and find.
       *
       * An officer who holds NO branch keeps the old composition - otherwise the
       * screen would go blank on him before the OM has assigned anything.
       */
      $brQ = db()->prepare('SELECT branch FROM bdo_branches WHERE bdo = ?');
      $brQ->execute(array($bdo));
      $myBranches = array();
      foreach ($brQ->fetchAll() as $r) $myBranches[] = $r['branch'];
      $ids = array();
      if (count($myBranches)) {
        $bin = implode(',', array_fill(0, count($myBranches), '?'));
        $aq = db()->prepare("SELECT id FROM agents WHERE branch IN ($bin)" . perf_station_sql('agents', $month));
        $aq->execute($myBranches);
        foreach ($aq->fetchAll() as $r) $ids[] = (int)$r['id'];
      } else {
        /* NO LOCATION, NOT HIS AGENT - the old rule, for an officer with no
         * branch yet: a file can credit a serve without anybody ever capturing
         * where the man is, and such an agent is in nobody's round. */
        $mineQ = db()->prepare('SELECT k.agent_id FROM agent_month_kpi k
                                JOIN agents a ON a.id = k.agent_id
                                WHERE k.month = ? AND k.bdo = ? AND k.kpi = "served"
                                  AND TRIM(a.physical_location) <> ""');
        $mineQ->execute(array($month, $bdo));
        foreach ($mineQ->fetchAll() as $r) $ids[] = (int)$r['agent_id'];
        foreach ($prio as $aid => $x) $ids[] = (int)$aid;
        foreach ($uploaded as $aid => $x) $ids[] = (int)$aid;
      }
      $ids = array_values(array_unique($ids));
      /* the NEW and carried-over badges are drawn from the base table, so they
       * must not claim an agent the branch rule has just left out */
      if (count($myBranches)) {
        $idSet = array_flip($ids);
        $prio = array_intersect_key($prio, $idSet);
        $uploaded = array_intersect_key($uploaded, $idSet);
      }

      $agents = array();
      if ($ids) {
        $in = implode(',', array_fill(0, count($ids), '?'));
        /* PRIORITY BASE: the money at the top. An officer works down a list,
         * so the list decides what gets done - highest commission first, and
         * the ones carrying nothing at the bottom. */
        $q = db()->prepare("SELECT a.id, a.acc, a.name, a.phone, a.branch, a.station, a.physical_location,
                                   a.loc_by, a.loc_at,
                                   a.act_current, a.act_prev, a.act_month, a.act_base_month,
                                   COALESCE(h.commission, 0) commission"
                           . " FROM agents a LEFT JOIN high_earners h ON h.acc = a.acc
                               WHERE a.id IN ($in)
                               ORDER BY COALESCE(h.commission, 0) DESC, a.name");
        $q->execute($ids);
        $agents = $q->fetchAll();
      }
      $ever = array();
      foreach (db()->query('SELECT DISTINCT agent_id FROM service_history WHERE served_status = "SERVED"')->fetchAll() as $r) $ever[$r['agent_id']] = true;
      /* field-recruited agents (base kind='new') read as NEW, not never-served */
      $rq = db()->prepare('SELECT agent_id FROM base WHERE month = ? AND kind = "new"');
      $rq->execute(array($month));
      foreach ($rq->fetchAll() as $r) $ever[$r['agent_id']] = true;

      /* Shared KPI state for these agents this month: kpi => {by, src} - visible
       * to every BDO so nobody repeats work already done by a colleague. */
      $kpiMap = array(); $servedNow = 0;
      if ($ids) {
        $in = implode(',', array_fill(0, count($ids), '?'));
        $kq = db()->prepare("SELECT k.agent_id, k.kpi, k.bdo, k.source, k.proof, k.proof_note, k.at, u.label AS up_label, u.at AS up_at
                             FROM agent_month_kpi k LEFT JOIN uploads u ON u.id = k.upload_id
                             WHERE k.month = ? AND k.agent_id IN ($in)");
        $kq->execute(array_merge(array($month), $ids));
        foreach ($kq->fetchAll() as $r) {
          if (!isset($kpiMap[$r['agent_id']])) $kpiMap[$r['agent_id']] = array();
          $kpiMap[$r['agent_id']][$r['kpi']] = mark_provenance($r);
          if ($r['kpi'] === 'served' && $r['bdo'] === $bdo) $servedNow++;
        }
      }

      /* activeness-specialist extras: last transaction date + won't-return marks */
      $lastTx = array(); $wr = array(); $inFile = array();
      if ($ids) {
        $in2 = implode(',', array_fill(0, count($ids), '?'));
        $tq2 = db()->prepare("SELECT agent_id, MAX(NULLIF(date,'')) d FROM service_history WHERE agent_id IN ($in2) GROUP BY agent_id");
        $tq2->execute($ids);
        foreach ($tq2->fetchAll() as $r) $lastTx[$r['agent_id']] = (string)$r['d'];
        /* has a performance file covered him THIS month, or is his activeness
         * still the state carried over from the month that ended? */
        $ifq = db()->prepare("SELECT DISTINCT agent_id FROM service_history
                              WHERE month = ? AND source <> 'bdo' AND agent_id IN ($in2)");
        $ifq->execute(array_merge(array($month), $ids));
        foreach ($ifq->fetchAll() as $r) $inFile[$r['agent_id']] = true;
        $wq = db()->prepare("SELECT agent_id, bdo FROM wont_return WHERE agent_id IN ($in2)");
        $wq->execute($ids);
        foreach ($wq->fetchAll() as $r) $wr[$r['agent_id']] = $r['bdo'];
      }

      /* transaction acceleration: target, done, left - per agent */
      $accel = accel_map($month, $ids);
      $claims = accel_claim_map($month, $ids);
      foreach ($agents as &$a) {
        $id = (int)$a['id'];
        $a['accel'] = isset($accel[$id]) ? $accel[$id] : null;
        $a['accelClaim'] = isset($claims[$id]) ? $claims[$id] : null;
        $a['level'] = isset($prio[$id]) ? 'priority' : (isset($ever[$id]) ? 'new' : 'never');
        $a['kpi'] = isset($kpiMap[$id]) ? $kpiMap[$id] : new stdClass();
        $a['actStatus'] = strtoupper((string)$a['act_current']);
        $a['actPrev'] = strtoupper((string)$a['act_prev']);
        /* this month's base file counts too - its status is not carried */
        $a['actFromFile'] = isset($inFile[$id]) || (string)$a['act_base_month'] === $month;
        $a['lastTx'] = isset($lastTx[$id]) ? $lastTx[$id] : '';
        $a['wontReturn'] = isset($wr[$id]);
        $a['band'] = he_band($a['acc']); /* LIST A..E, or F */
        $a['locBy'] = (string)$a['loc_by']; $a['locByName'] = loc_by_name($a['loc_by']); $a['locAt'] = (string)$a['loc_at'];
        unset($a['loc_by'], $a['loc_at']);
        unset($a['act_current'], $a['act_month'], $a['act_prev'], $a['act_base_month']);
      }
      unset($a);
      /* highest-value agents first, then alphabetical */
      $bandOrder = array('A'=>0,'B'=>1,'C'=>2,'D'=>3,'E'=>4,'F'=>5);
      usort($agents, function ($x, $y) use ($bandOrder) {
        if ($bandOrder[$x['band']] !== $bandOrder[$y['band']]) return $bandOrder[$x['band']] - $bandOrder[$y['band']];
        return strcmp($x['name'], $y['name']);
      });

      /*
       * This BDO's weighted performance for the month (if the OM set his
       * targets), computed TWICE - and the two have swapped places.
       *
       * $perf is now the REAL one: flagged claims do not count towards it.
       * $perfIfCleared is what it would become if every flag against him were
       * cleared - the size of the prize for answering them, which is the only
       * reason to show him a second number at all.
       */
      $perf = null; $perfIfCleared = null;
      $tq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ? AND bdo = ?');
      $tq->execute(array($month, $bdo));
      if ($t = $tq->fetch()) {
        $isSpec = user_specialty($bdo) === 'activeness';
        $sa = bdo_scored_actuals($month, $bdo);
        $perf = $isSpec ? bdo_score_specialist($sa, $t) : bdo_score($sa, $t);
        /* every claim counted, flags and all - what answering them is worth */
        $ra = bdo_actuals($month, $bdo);
        $perfIfCleared = $isSpec ? bdo_score_specialist($ra, $t) : bdo_score($ra, $t);
      }
      /* how many of his claims are under query right now */
      $fq2 = db()->prepare('SELECT COUNT(*) c FROM flags WHERE month = ? AND bdo = ?');
      $fq2->execute(array($month, $bdo));
      $myFlagCount = (int)$fq2->fetch()['c'];

      /* SPECIAL agents: served by partners this month - every BDO should build
       * the relationship and capture the physical location. */
      $sp = db()->prepare('SELECT a.id, a.acc, a.name, a.phone, a.branch, a.physical_location
                           FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                           WHERE k.month = ? AND k.kpi = "served" AND k.bdo = "partners"
                           ORDER BY (a.physical_location = "") DESC, a.name LIMIT 100');
      $sp->execute(array($month));
      $special = $sp->fetchAll();

      /*
       * UNCLAIMED AGENTS - the men the monthly database file brought in whom no
       * BDO has taken yet. They are not in anybody's round, so without this they
       * sit in the system invisible until someone happens to search for them.
       * A BDO serves one and the agent becomes his. Station-scoped like
       * everything else.
       */
      $scope2 = station_scope($u);
      $uc = array();
      $ucSql = "SELECT a.id, a.acc, a.name, a.phone, a.branch, a.station, a.physical_location,
                       a.act_current, a.act_prev, a.act_month
                FROM agents a
                WHERE NOT EXISTS (SELECT 1 FROM base b WHERE b.month = ? AND b.agent_id = a.id)
                  /* Served already? Then he is somebody's and does not belong
                   * here - UNLESS nobody knows where he is. A file can credit a
                   * serve without ever capturing a location, and such an agent
                   * is in no round (see v19) and would otherwise be invisible
                   * to everyone. He belongs on this list until a BDO goes out,
                   * finds him and pins the place. */
                  AND (TRIM(a.physical_location) = ''
                       OR NOT EXISTS (SELECT 1 FROM agent_month_kpi k WHERE k.month = ? AND k.agent_id = a.id AND k.kpi = 'served'))";
      $ucVals = array($month, $month);
      if ($scope2 !== '') { $ucSql .= ' AND (a.station = ? OR a.station = "")'; $ucVals[] = $scope2; }
      /* a station no longer worked is in nobody's round on purpose */
      $ucSql .= perf_station_sql('a', $month);
      $ucSql .= ' ORDER BY a.name LIMIT 300';
      /* HIS BRANCH AND NOTHING ELSE (v1.95). An officer who holds a branch was
       * also offered every agent in the branches nobody holds - a second list
       * one tap away on the same page, which read as My Branch showing the
       * whole station. Those agents are the OM's to place (Unallocated
       * branches on the scorecard). An officer with no branch yet still gets
       * the list, or his page would be empty. */
      $ucRows = array();
      if (!count($myBranches)) {
        $ucq = db()->prepare($ucSql);
        $ucq->execute($ucVals);
        $ucRows = $ucq->fetchAll();
      }
      foreach ($ucRows as $a2) {
        $a2['level'] = 'unclaimed';
        $a2['kpi'] = new stdClass();
        $a2['actStatus'] = strtoupper((string)$a2['act_current']);
        $a2['actPrev'] = strtoupper((string)$a2['act_prev']);
        $a2['actFromFile'] = false;
        $a2['lastTx'] = ''; $a2['wontReturn'] = false;
        $a2['band'] = he_band($a2['acc']);
        unset($a2['act_current'], $a2['act_month'], $a2['act_prev']);
        $uc[] = $a2;
      }

      /*
       * WHERE HE STANDS AMONG THE OTHERS - by the size of the round he has
       * built, and by how much of it he has actually served. Two different
       * things: a big base worked badly and a small base finished are both
       * halfway stories, and he should see which one he is.
       */
      $rq3 = db()->query("SELECT b.bdo, COUNT(DISTINCT b.agent_id) n FROM base b
                          WHERE b.month = " . db()->quote($month) . "
                            AND b.bdo NOT IN ('partners','unassigned') GROUP BY b.bdo");
      $baseSizes = array();
      foreach ($rq3->fetchAll() as $r3) $baseSizes[$r3['bdo']] = (int)$r3['n'];
      $sq3 = db()->query("SELECT k.bdo, COUNT(DISTINCT k.agent_id) n FROM agent_month_kpi k
                          JOIN base b ON b.month = k.month AND b.bdo = k.bdo AND b.agent_id = k.agent_id
                          WHERE k.month = " . db()->quote($month) . " AND k.kpi = 'served'
                            AND k.bdo NOT IN ('partners','unassigned') GROUP BY k.bdo");
      $servedSizes = array();
      foreach ($sq3->fetchAll() as $r3) $servedSizes[$r3['bdo']] = (int)$r3['n'];

      $myBase = isset($baseSizes[$bdo]) ? $baseSizes[$bdo] : 0;
      $myServed = isset($servedSizes[$bdo]) ? $servedSizes[$bdo] : 0;
      $baseRank = 1; $covRank = 1;
      $myCov = $myBase > 0 ? $myServed / $myBase : 0;
      foreach ($baseSizes as $b3 => $n3) {
        if ($b3 === $bdo) continue;
        if ($n3 > $myBase) $baseRank++;
        $c3 = $n3 > 0 ? (isset($servedSizes[$b3]) ? $servedSizes[$b3] : 0) / $n3 : 0;
        if ($c3 > $myCov) $covRank++;
      }
      $peers = count($baseSizes) ? count($baseSizes) : 1;
      $biggest = $baseSizes ? max($baseSizes) : 0;

      respond(array(
        'bdo' => $bdo, 'month' => $month, 'monthStatus' => month_status($month),
        /* which KPI chips his round should draw this month */
        'activeKpis' => kpi_marks_active($month),
        'counts' => array('priority' => count($prio), 'newAgents' => count(array_diff_key($uploaded, $prio)),
                          'total' => count($ids), 'served' => $servedNow, 'unclaimed' => count($uc)),
        /* the nine numbers on his dashboard: where he is and what is left */
        'progress' => base_progress($month, $ids),
        'branches' => $myBranches,
        'accelClaimsOpen' => accel_claims_open(),
        'agents' => $agents, 'unclaimed' => $uc,
        'performance' => $perf, 'performanceIfCleared' => $perfIfCleared, 'flagCount' => $myFlagCount,
        'standing' => array('base' => $myBase, 'served' => $myServed,
                            'coverage' => $myBase > 0 ? (int)round($myCov * 100) : null,
                            'baseRank' => $baseRank, 'coverageRank' => $covRank,
                            'peers' => $peers, 'biggestBase' => $biggest),
        'special' => $special,
      ));
    }

    /*
     * BDO marks ONE KPI on an agent for the currently OPEN month:
     *   served (NOT_SERVED -> SERVED), visit (NO -> YES), apk (NO -> YES),
     *   active (Inactive -> Active).
     * The unique ledger row means the FIRST BDO gets the credit; anyone else is
     * blocked and told who already did it.
     */
    case 'kpi_mark': {
      $u = require_auth();
      /* 'mybase' is the FIELD officer's permission and the OM does not carry
       * it - he has no base of his own. He still has to be able to award a
       * partner-served agent, which is now his decision alone, so management
       * passes this gate on its own authority. */
      if (!is_manager($u)) require_perm($u, 'mybase', 'e');
      $agentId = (int)bval('agentId');
      $kpi = (string)bval('kpi');
      if (!in_array($kpi, array('served', 'visit', 'apk', 'active'), true)) fail('Unknown KPI');
      $month = open_month();
      /* The month's set-up can switch a KPI off. Hiding the chip is not enough -
       * anyone can post straight to this endpoint - so the refusal lives here. */
      if (!in_array($kpi, kpi_marks_active($month), true)) {
        fail('That KPI is not being measured this month', 409);
      }
      $ag = db()->prepare('SELECT * FROM agents WHERE id = ?');
      $ag->execute(array($agentId));
      $agent = $ag->fetch();
      if (!$agent) fail('Agent not found', 404);
      $bdo = $u['username'];
      /*
       * THE OM MAY MARK ON BEHALF OF AN OFFICER.
       * Only for him: without it, making the partner-served claim OM-only
       * would be a dead end - the OM could take the agent off the partner but
       * only ever into his own name, which is not a BDO's month and not what
       * anyone is paid on. `awardTo` names the officer who did the work.
       */
      $awardedBy = '';
      $awardTo = strtolower(trim((string)bval('awardTo')));
      if ($awardTo !== '' && $awardTo !== $u['username']) {
        require_manager($u);
        $awq = db()->prepare("SELECT username FROM users WHERE username = ? AND role = 'bdo'");
        $awq->execute(array($awardTo));
        if (!$awq->fetch()) fail('No such BDO: ' . $awardTo, 404);
        $bdo = $awardTo;
        $awardedBy = $u['username'];
      }

      /* Serving ALWAYS goes through the serve dialog: the BDO confirms the
       * agent's physical location AND gets the chance to attach the serving
       * receipt photo. Knowing the location already is not enough - without the
       * dialog there was no way to attach a receipt at all. The client signals
       * it has been through the dialog by sending confirmed=1; the photo itself
       * stays optional unless the OM made it compulsory. */
      $proofFile = ''; $proofNote = '';
      /* Did the office file put THIS agent down to the partner this month?
       * Claiming such an agent is the one case where evidence matters most, so
       * the receipt photo is demanded whatever the global setting says, and the
       * OM is told about the claim the moment it is made. */
      $partnerServed = false;
      if ($kpi === 'served') {
        $psq = db()->prepare("SELECT 1 FROM service_history
                              WHERE agent_id = ? AND month = ? AND source <> 'bdo'
                                AND served_status = 'SERVED' AND bdo = 'partners' LIMIT 1");
        $psq->execute(array($agentId, $month));
        $partnerServed = (bool)$psq->fetch();
      }
      /*
       * AN AGENT THE FILE GAVE TO THE PARTNER IS THE OM'S TO AWARD, NOBODY
       * ELSE'S. The BDO used to take him on the strength of a receipt photo
       * and the OM learned of it afterwards, from a flag, with the credit
       * already counting towards a commission. Judging it after the fact is
       * the wrong way round: the office record says the partner served this
       * agent, and overturning the office record is a management decision.
       * The BDO's route is to tell his OM, who awards it with awardTo.
       */
      $mayTakePartner = is_manager($u) || partner_claim_allowed($u['username']);
      if ($partnerServed && !$mayTakePartner) {
        fail('The performance file credits the PARTNER with serving this agent - ask your OM to award him to you', 403,
             array('partnerServed' => true, 'omOnly' => true));
      }
      /* An officer the OM has trusted with partner work leaves a trail every
       * time he uses it. The grant is the OM's decision; the record of what
       * was done with it is how he keeps deciding. */
      if ($partnerServed && !is_manager($u)) {
        audit($u['id'], 'partner_claim_used', $u['username'] . ' took partner-served agent=' . $agentId . ' month=' . $month);
      }
      /* Stamp it whether or not he named someone else: the point of awarded_by
       * is that a manager ruled on this claim, so the next upload does not
       * re-open it. An OM who takes the agent into his own name has ruled
       * just as much as one who hands him to a BDO. */
      if ($partnerServed) $awardedBy = $u['username'];

      if ($kpi === 'served') {
        $loc = trim((string)bval('location'));
        $confirmed = (string)bval('confirmed') !== '';
        /* The receipt rule is the FIELD officer's rule. A manager marking is
         * the authority that rule produces evidence for, and $bdo may now be
         * somebody else entirely - holding the OM to another man's compulsory
         * photo would block the award and tell him it was 'compulsory for
         * you', which it is not. */
        $rule = is_manager($u) ? 'optional' : receipt_rule_for($bdo, 'serve');
        if (!$confirmed) {
          fail('Confirm the location and attach the serving receipt', 400,
               array('needLocation' => true, 'receiptRule' => $rule,
                     'partnerServed' => $partnerServed,
                     'agentLoc' => (string)$agent['physical_location']));
        }
        if ($loc !== '') {
          set_agent_location($agentId, $loc, $u['username']);
        } elseif (trim((string)$agent['physical_location']) === '') {
          fail('Physical location required before marking served', 400,
               array('needLocation' => true, 'receiptRule' => $rule, 'partnerServed' => $partnerServed));
        }
        $img = (string)bval('proof');
        if ($img !== '') $proofFile = save_proof_image($img);
        elseif (receipt_rule_for($bdo, 'serve') === 'required' && !is_manager($u)) {
          fail('Attach the serving receipt photo - the OM has made it compulsory for you', 400,
               array('needLocation' => true, 'receiptRule' => 'required', 'agentLoc' => (string)$agent['physical_location']));
        }
      }

      /* Real-status guard: an agent already ACTIVE (from the file) cannot be
       * "waked" again. (served/visit/apk are guarded by the ledger below.) */
      if ($kpi === 'active' && strtoupper($agent['act_current']) === 'ACTIVE') {
        fail('Agent is already Active this month - nothing to wake', 409);
      }

      /* WAKING needs proof: a photo of the agent's transaction receipts, OR a
       * typed commitment that the BDO is sure the agent transacted. He must
       * also CONFIRM the agent's physical location so the follow-up team knows
       * where to find him.
       *
       * NOT ONLY the agents marked INACTIVE. This tested for INACTIVE exactly,
       * so an agent whose activeness cell the file has never carried - status
       * blank, which is common - could be claimed for the activeness credit
       * with no photo, no note and no location at all. The credit feeds his
       * weighted score and the office achievement the commission is settled
       * on, so it was evidence-free money. Anyone not already ACTIVE now goes
       * through the same gate; the agent who IS active was already refused
       * above. */
      if ($kpi === 'active' && strtoupper((string)$agent['act_current']) !== 'ACTIVE') {
        $img = (string)bval('proof');
        $proofNote = mb_substr(trim((string)bval('proofNote')), 0, 255);
        $wakeLoc = trim((string)bval('location'));
        /* the OM decides whether a typed commitment is still acceptable */
        $wakeMode = receipt_rule_for($bdo, 'wake');
        if ($img === '' && $wakeMode === 'photo') {
          fail('Attach the receipt photo - a typed note is not accepted for waking', 400,
               array('needProof' => true, 'photoOnly' => true, 'agentLoc' => (string)$agent['physical_location']));
        }
        if ($img === '' && mb_strlen($proofNote) < 10) {
          fail('Attach a receipt photo OR write how you are sure the agent transacted (at least 10 characters)', 400,
               array('needProof' => true, 'agentLoc' => (string)$agent['physical_location']));
        }
        if ($wakeLoc === '' && trim((string)$agent['physical_location']) === '') {
          fail('Confirm the agent\'s physical location for the follow-up', 400,
               array('needProof' => true, 'agentLoc' => ''));
        }
        if ($img !== '') $proofFile = save_proof_image($img);
        if ($wakeLoc !== '') set_agent_location($agentId, $wakeLoc, $u['username']);
      }

      /* already done by someone? */
      $chk = db()->prepare('SELECT bdo, at FROM agent_month_kpi WHERE month = ? AND agent_id = ? AND kpi = ?');
      $chk->execute(array($month, $agentId, $kpi));
      if ($done = $chk->fetch()) {
        fail('Already done by ' . $done['bdo'] . ' on ' . substr($done['at'], 0, 16) . ' - no need to repeat', 409);
      }
      db()->prepare('INSERT INTO agent_month_kpi (month, agent_id, kpi, bdo, source, proof, proof_note, awarded_by) VALUES (?,?,?,?, "bdo", ?, ?, ?)')
          ->execute(array($month, $agentId, $kpi, $bdo, $proofFile, $proofNote, $awardedBy));
      if ($kpi === 'served') {
        db()->prepare('INSERT INTO service_history (agent_id, bdo, month, date, time, served_status, source)
                       VALUES (?,?,?,?,?, "SERVED", "bdo")')
            ->execute(array($agentId, $bdo, $month, date('Y-m-d'), date('H:i')));
      }
      /* Waking an agent updates his real status so the chip locks and he cannot
       * be waked again (counts in this BDO's performance, not the office file). */
      if ($kpi === 'active') {
        db()->prepare('UPDATE agents SET act_current = "ACTIVE", act_month = ? WHERE id = ?')->execute(array($month, $agentId));
      }
      /*
       * SERVING - AND ONLY SERVING - PUTS AN AGENT IN A ROUND.
       *
       * The round is the list of agents this officer has actually served, with
       * their physical locations captured. Nothing else earns an agent:
       * ticking a visit, an APK upgrade or an activeness wake is work done on
       * somebody else's agent, not a claim on him, and it used to quietly move
       * him into the ticker's round anyway - which is how officers ended up
       * holding agents they had never served.
       *
       * When serving DOES happen the transfer is immediate: the agent leaves
       * whoever held him before, so two officers are never sent to the same
       * door, and next month he carries to the man who served him. The credit
       * already follows the same rule - agent_month_kpi records who did the
       * work.
       */
      if ($kpi === 'served') {
        $prev = db()->prepare('SELECT bdo FROM base WHERE month = ? AND agent_id = ?');
        $prev->execute(array($month, $agentId));
        $before = ($pr = $prev->fetch()) ? $pr['bdo'] : '';
        /*
         * SERVING NO LONGER MOVES AN AGENT. He belongs to whoever holds his
         * branch, and a visit from another officer does not change which
         * branch the shop is in. Where the branch has no owner the old
         * serving-wins transfer still applies, so unassigned branches behave
         * exactly as they did.
         */
        if ($before !== $bdo && branch_owner_of_agent($agentId) === '') {
          db()->prepare('DELETE FROM base WHERE month = ? AND agent_id = ?')->execute(array($month, $agentId));
          db()->prepare('INSERT INTO base (month, bdo, agent_id, kind) VALUES (?,?,?, "served")')
              ->execute(array($month, $bdo, $agentId));
          if ($before !== '' && $before !== 'partners' && $before !== 'unassigned') {
            audit($u['id'], 'base_transfer',
                  $month . ': agent ' . $agentId . ' moved from ' . $before . ' to ' . $bdo . ' - ' . $bdo . ' served him');
          }
        }
      }
      /* NB: no base write for visit / apk / active. Deliberate - see above. */
      /* A partner-served agent now reaches this line only because the OM
       * awarded him, so there is nothing left to accuse anyone of: the flag
       * existed to put the claim in front of the OM, and the OM is the one who
       * made it. Raising one here would have him clearing his own decision
       * every month. The audit trail keeps the record instead.
       */
      if ($partnerServed) {
        audit($u['id'], 'partner_award',
              $u['username'] . ' awarded partner-served agent=' . $agentId . ' to ' . $bdo . ' ' . $month);
      }
      specialist_touch_report($u);
      audit($u['id'], 'kpi_mark', $bdo . ' ' . $kpi . ' agent=' . $agentId . ' ' . $month);
      respond(array('ok' => true, 'kpi' => $kpi, 'month' => $month, 'by' => $bdo,
                    'partnerClaim' => $partnerServed));
    }

    /* Serve a wake-proof photo (auth-checked; files are blocked from direct URL access). */
    /*
     * THE OM RULES ON A RECEIPT: confirmed, or false.
     *
     * A photo was demanded, stored, and then believed - the app checked that
     * one existed and never that it showed anything. A verdict of FALSE takes
     * the credit back with it, by exactly the route kpi_unmark uses when the
     * OM overturns a mark, so a rejected claim leaves the month in the same
     * state as a claim never made.
     *
     * The photo is NEVER deleted. It is the evidence the ruling rests on, and
     * a ruling whose evidence has been thrown away cannot be reviewed.
     */
    case 'proof_verdict': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      $agentId = (int)num(bval('agentId'));
      $kpi = (string)bval('kpi') === 'served' ? 'served' : 'active';
      $month = preg_match('/^\d{4}-\d{2}$/', (string)bval('month')) ? (string)bval('month') : open_month();
      $verdict = (string)bval('verdict') === 'fake' ? 'fake' : 'ok';
      $note = mb_substr(trim((string)bval('note')), 0, 255);
      if ($verdict === 'fake' && $note === '') fail('Say what is wrong with the photo - the officer is owed a reason');
      $q = db()->prepare('SELECT bdo, source, proof FROM agent_month_kpi WHERE month = ? AND agent_id = ? AND kpi = ?');
      $q->execute(array($month, $agentId, $kpi));
      $row = $q->fetch();
      if (!$row) fail('No such mark to rule on', 404);
      db()->prepare('INSERT INTO proof_verdicts (month, agent_id, kpi, bdo, verdict, note, proof, by_user)
                     VALUES (?,?,?,?,?,?,?,?)')
          ->execute(array($month, $agentId, $kpi, $row['bdo'], $verdict, $note, (string)$row['proof'], $u['username']));
      if ($verdict === 'fake') {
        db()->prepare('DELETE FROM agent_month_kpi WHERE month = ? AND agent_id = ? AND kpi = ?')
            ->execute(array($month, $agentId, $kpi));
        if ($kpi === 'served') {
          db()->prepare('DELETE FROM service_history WHERE month = ? AND agent_id = ? AND bdo = ?')
              ->execute(array($month, $agentId, $row['bdo']));
        }
      }
      audit($u['id'], 'proof_verdict', $verdict . ' ' . $kpi . ' agent=' . $agentId . ' bdo=' . $row['bdo'] .
                                       ($note !== '' ? ' - ' . $note : ''));
      respond(array('ok' => true, 'verdict' => $verdict, 'bdo' => $row['bdo']));
    }

    /* Every ruling made this month, newest first - the OM's own record. */
    case 'proof_verdicts': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $q = db()->prepare('SELECT v.*, a.name agent_name, a.acc FROM proof_verdicts v
                          LEFT JOIN agents a ON a.id = v.agent_id
                          WHERE v.month = ? ORDER BY v.id DESC LIMIT 300');
      $q->execute(array($month));
      respond(array('month' => $month, 'rows' => $q->fetchAll()));
    }

    /*
     * THE OFFICE-WIDE NOTICE.
     *
     * Naming a man in front of the whole team is a heavy thing, so it is one
     * deliberate act by the OM and not a side effect of a verdict - a false
     * receipt might be a bad photo, and the second one might be carelessness.
     * It carries who posted it and when, and it stays up until he takes it
     * down, because a warning nobody can trace back to a person is a rumour.
     */
    case 'notice_save': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      $text = mb_substr(trim((string)bval('text')), 0, 300);
      if ($text === '') {
        setting_set('office_notice', '');
        audit($u['id'], 'notice_clear', 'notice taken down');
        respond(array('ok' => true, 'notice' => null));
      }
      $n = array('text' => $text, 'by' => $u['username'], 'at' => date('Y-m-d H:i'));
      setting_set('office_notice', json_encode($n));
      audit($u['id'], 'notice_set', $text);
      respond(array('ok' => true, 'notice' => $n));
    }

    /*
     * ===================== THE ACTIVENESS SCREEN =====================
     *
     * Everything about a sleeping agent, in one place, because it was in four
     * and so it was in none: the list lived under My Agent Base, the wake
     * chips on the agent cards, the recruits in their own pipeline, and the
     * officer had to remember where each thing was to do one job.
     *
     * Three lists, one call - a phone on a field connection should ask once:
     *
     *   sleeping  - who is still asleep, and what was said about him
     *   waked     - who he has woken this month, with the proof flag
     *   recruits  - who he has brought in, which is the other half of the
     *               same KPI: activeness is waked PLUS recruited, so showing
     *               them apart was showing half a score.
     */
    case 'activeness_panel': {
      $u = require_auth();
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      /* The OM is looking at the office; an officer is looking at himself. */
      $all = is_manager($u);
      $me = $u['username'];

      /* SLEEPING. The lost ones - active last month, silent now - first: they
       * are the ones a visit is most likely to bring back. */
      $sq = db()->prepare("SELECT a.id, a.acc, a.name, a.phone, a.branch, a.station,
                                  a.physical_location, a.act_prev,
                                  w.note wr_note, w.bdo wr_bdo
                           FROM agents a
                           LEFT JOIN wont_return w ON w.agent_id = a.id
                           WHERE a.act_current = 'INACTIVE'" . perf_station_sql('a', $month) . "
                           ORDER BY (w.agent_id IS NOT NULL), (a.act_prev = 'ACTIVE') DESC, a.station, a.name
                           LIMIT 600");
      $sq->execute();
      $sleeping = $sq->fetchAll();
      /* the list stops at 600; the count must not, or the tab reads 600 in a
       * month the file says 1,400 are asleep */
      $sleepingTotal = (int)db()->query("SELECT COUNT(*) c FROM agents a WHERE a.act_current = 'INACTIVE'" .
                                        perf_station_sql('a', $month))->fetch()['c'];

      /* WAKED this month. hasProof only - the photo itself is management's. */
      $wsql = "SELECT k.agent_id, k.bdo, k.at, k.proof <> '' hasProof, k.source,
                      a.acc, a.name, a.station, a.physical_location
               FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
               WHERE k.month = ? AND k.kpi = 'active'" . ($all ? '' : ' AND k.bdo = ?') .
              ' ORDER BY k.at DESC LIMIT 400';
      $wq = db()->prepare($wsql);
      $wq->execute($all ? array($month) : array($month, $me));

      /* RECRUITED. The other half of the same KPI. */
      $rsql = 'SELECT id, bdo, name, phone, branch, acc, stage, submitted_at, done_at, agent_id
               FROM recruits WHERE 1' . ($all ? '' : ' AND bdo = ?') .
              ' ORDER BY (stage < 5) DESC, id DESC LIMIT 300';
      $rq = db()->prepare($rsql);
      $rq->execute($all ? array() : array($me));

      respond(array('month' => $month, 'all' => $all, 'me' => $me,
                    'sleeping' => $sleeping, 'sleepingTotal' => $sleepingTotal,
                    'waked' => $wq->fetchAll(), 'recruits' => $rq->fetchAll(),
                    'canEdit' => can($u, 'mybase', 'e'),
                    'serveReceipt' => receipt_rule_for($me, 'wake')));
    }

    case 'wake_proof': {
      $u = require_auth();
      /*
       * THE PHOTO IS MANAGEMENT'S TO LOOK AT, AND NOBODY ELSE'S.
       *
       * It used to be the officer's own too. That sounds fair and is not: a
       * receipt is evidence about him, and evidence a man can open, check and
       * re-take is evidence he can tune. The office keeps it; he keeps the
       * knowledge that it was received. He can still SEE that a proof is
       * attached to a mark - what he cannot do is open it.
       */
      if (!is_manager($u)) fail('Receipt photos are opened by management only', 403);
      $agentId = (int)($_GET['agent'] ?? 0);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $pk = ($_GET['kpi'] ?? 'active') === 'served' ? 'served' : 'active';
      $st = db()->prepare('SELECT proof, bdo FROM agent_month_kpi WHERE month = ? AND agent_id = ? AND kpi = "' . $pk . '"');
      $st->execute(array($month, $agentId));
      $r = $st->fetch();
      /*
       * A RECEIPT BELONGS TO THE MAN WHO TOOK IT, AND TO MANAGEMENT.
       *
       * Any signed-in officer could walk ?agent=1,2,3... and pull every receipt
       * photo in the company, in any station - the one place the app handed out
       * another officer's evidence. Management still sees everything, because
       * judging a claim is the entire point of the flag; an officer now sees
       * only the proof he took himself.
       */
      if ($r && !is_manager($u) && (string)$r['bdo'] !== (string)$u['username']) {
        fail('That proof belongs to another BDO', 403);
      }
      /* filename came from bin2hex() - sanitize anyway so no path can sneak in */
      $file = $r ? preg_replace('/[^a-z0-9.]/', '', (string)$r['proof']) : '';
      $path = __DIR__ . '/uploads/proofs/' . $file;
      if ($file === '' || !is_file($path)) fail('No proof photo for this agent', 404);
      $ext = pathinfo($file, PATHINFO_EXTENSION);
      header('Content-Type: ' . ($ext === 'png' ? 'image/png' : ($ext === 'webp' ? 'image/webp' : 'image/jpeg')));
      header('X-Content-Type-Options: nosniff');
      header('Cache-Control: private, max-age=3600');
      readfile($path);
      exit;
    }

    /*
     * BDO recruits a BRAND-NEW agent in the field: acc name, acc number, branch,
     * phone and physical location - all required. The agent joins his base as
     * NEW + ACTIVE, and the activeness credit counts in HIS performance
     * (recruiting = activeness work, same as waking).
     */
    case 'agent_recruit': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $month = open_month();
      if (month_status($month) !== 'OPEN') fail('Month is not open');
      $name = trim((string)bval('name'));
      $acc = trim((string)bval('acc'));
      $phone = trim((string)bval('phone'));
      $branch = trim((string)bval('branch'));
      $loc = trim((string)bval('location'));
      $branch = branch_for_recruit($u, $branch);
      if ($name === '' || $acc === '' || $phone === '' || $branch === '' || $loc === '') {
        fail('Fill everything: acc name, acc number, branch, phone and physical location');
      }
      if (strlen($acc) > 64 || !preg_match('/^[A-Za-z0-9\-\/]+$/', $acc)) fail('Acc number: letters and digits only');
      $chk = db()->prepare('SELECT id FROM agents WHERE acc = ?');
      $chk->execute(array($acc));
      if ($chk->fetch()) fail('An agent with acc ' . $acc . ' already exists - find him on the agent list', 409);
      db()->prepare('INSERT INTO agents (acc, name, phone, branch, station, physical_location, act_current, act_month)
                     VALUES (?,?,?,?,?,?, "ACTIVE", ?)')
          ->execute(array($acc, $name, $phone, $branch, (string)$u['station'], $loc, $month));
      $agentId = (int)db()->lastInsertId();
      set_agent_location($agentId, $loc, $u['username'], true);
      db()->prepare('INSERT IGNORE INTO base (month, bdo, agent_id, kind) VALUES (?,?,?, "new")')
          ->execute(array($month, $u['username'], $agentId));
      /* the recruit counts as HIS activeness credit (reversible like any live mark) */
      db()->prepare('INSERT INTO agent_month_kpi (month, agent_id, kpi, bdo, source) VALUES (?,?, "active", ?, "bdo")')
          ->execute(array($month, $agentId, $u['username']));
      specialist_touch_report($u);
      audit($u['id'], 'agent_recruit', $u['username'] . ' recruited ' . $acc . ' (' . $name . ') ' . $month);
      respond(array('ok' => true, 'agentId' => $agentId));
    }

    /* ============ RECRUITMENT PIPELINE (activeness specialist) ============
     * Stages: 1 form submitted at a branch, held by the BANK CHAMPION
     *         2 passed the bank audit
     *         3 approved
     *         4 paid + POS assigned
     *         5 acc + physical location filled -> REAL agent created,
     *           activeness credit lands on the recruiting BDO.
     */
    case 'recruit_pipe_add': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $name = trim((string)bval('name'));
      $branch = trim((string)bval('branch'));
      $champ = trim((string)bval('champion'));
      $phone = trim((string)bval('phone'));
      /* this is the branch the agent will land in when the form is finished, so
       * it has to be one of his from the start */
      $branch = branch_for_recruit($u, $branch);
      if ($name === '' || $branch === '' || $champ === '') fail('Fill agent name, branch and the bank champion holding the form');
      db()->prepare('INSERT INTO recruits (bdo, name, branch, champion, phone) VALUES (?,?,?,?,?)')
          ->execute(array($u['username'], $name, $branch, $champ, $phone));
      specialist_touch_report($u);
      audit($u['id'], 'recruit_form', $name . ' @ ' . $branch . ' (champion ' . $champ . ')');
      respond(array('ok' => true, 'id' => (int)db()->lastInsertId()));
    }

    case 'recruit_pipe_advance': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $id = (int)bval('id');
      $st = db()->prepare('SELECT * FROM recruits WHERE id = ?');
      $st->execute(array($id));
      $rec = $st->fetch();
      if (!$rec) fail('Recruit not found', 404);
      $isOM = can($u, 'agents', 'e');
      if (!$isOM && $rec['bdo'] !== $u['username']) fail('Not your recruit', 403);
      $stage = (int)$rec['stage'];
      if ($stage >= 5) fail('This recruit is already a full agent');
      if ($stage === 1) {
        db()->prepare('UPDATE recruits SET stage = 2, audit_at = NOW() WHERE id = ?')->execute(array($id));
      } elseif ($stage === 2) {
        db()->prepare('UPDATE recruits SET stage = 3, approved_at = NOW() WHERE id = ?')->execute(array($id));
      } elseif ($stage === 3) {
        db()->prepare('UPDATE recruits SET stage = 4, paid_at = NOW() WHERE id = ?')->execute(array($id));
      } else {
        /* final: acc + location -> becomes a REAL agent, credited to the BDO */
        $acc = trim((string)bval('acc'));
        $loc = trim((string)bval('location'));
        if ($acc === '' || $loc === '') fail('Fill the agent acc number and physical location to finish');
        if (strlen($acc) > 64 || !preg_match('/^[A-Za-z0-9\-\/]+$/', $acc)) fail('Acc number: letters and digits only');
        /*
         * ONE ACC, ONE AGENT, ANYWHERE IN THE SYSTEM.
         *
         * The account number is the only thing about an agent that cannot be
         * spelt two ways, so it is the only safe test for 'we already have
         * him'. Checking the agents table alone was not enough: an acc can
         * also be sitting in ANOTHER officer's pipeline, finished a minute
         * before this one - and the loser of that race would otherwise be
         * told nothing and credited for a recruit the office already had.
         *
         * The message names where the clash is, because 'already exists' with
         * no owner sends a man to the OM to ask a question the app could have
         * answered.
         */
        $ck = db()->prepare('SELECT id FROM agents WHERE acc = ?');
        $ck->execute(array($acc));
        if ($ck->fetch()) {
          fail('Acc ' . $acc . ' is already an agent in the system - a recruit must be a NEW account', 409);
        }
        $ck2 = db()->prepare('SELECT bdo FROM recruits WHERE acc = ? AND id <> ? LIMIT 1');
        $ck2->execute(array($acc, $id));
        if ($other = $ck2->fetch()) {
          fail('Acc ' . $acc . ' has already been recruited by ' . $other['bdo'] . ' - one account cannot be recruited twice', 409);
        }
        $month = open_month();
        db()->prepare('INSERT INTO agents (acc, name, phone, branch, station, physical_location, act_current, act_month)
                       VALUES (?,?,?,?,?,?, "ACTIVE", ?)')
            ->execute(array($acc, $rec['name'], $rec['phone'], $rec['branch'], (string)$u['station'], $loc, $month));
        $agentId = (int)db()->lastInsertId();
        set_agent_location($agentId, $loc, $u['username'], true);
        db()->prepare('INSERT IGNORE INTO base (month, bdo, agent_id, kind) VALUES (?,?,?, "new")')
            ->execute(array($month, $rec['bdo'], $agentId));
        db()->prepare('INSERT INTO agent_month_kpi (month, agent_id, kpi, bdo, source) VALUES (?,?, "active", ?, "bdo")')
            ->execute(array($month, $agentId, $rec['bdo']));
        db()->prepare('UPDATE recruits SET stage = 5, done_at = NOW(), acc = ?, location = ?, agent_id = ? WHERE id = ?')
            ->execute(array($acc, $loc, $agentId, $id));
      }
      specialist_touch_report($u);
      audit($u['id'], 'recruit_stage', 'id=' . $id . ' -> stage ' . ($stage + 1));
      respond(array('ok' => true, 'stage' => $stage + 1));
    }

    /* BDO sees his own pipeline; OM/MD (targets.v) see everyone's. */
    /*
     * A NEW AGENT, ADDED BY THE OFFICER WHO BROUGHT HIM IN - in one step.
     *
     * The pipeline walks a recruit through five stages before he exists, which
     * is right for a prospect and wrong for a man already trading with an
     * account number in his hand. Here the officer types that number and the
     * agent is created in the main database, placed in his round, and counted
     * in his activeness, at once.
     *
     * The account number is the only thing about an agent that cannot be
     * spelt two ways, so it is the test for 'we already have him' - against
     * every agent in the system AND every recruit in anybody's pipeline. A
     * match is refused and the message says where the match is.
     *
     * It is not taken on trust: the activeness credit is a BDO mark like any
     * other, so the month-wide reconciliation checks it against the
     * performance file, and an account the file has never heard of raises a
     * flag for the OM.
     */
    case 'recruit_direct': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $acc  = trim((string)bval('acc'));
      $name = mb_substr(trim((string)bval('name')), 0, 191);
      $phone = mb_substr(trim((string)bval('phone')), 0, 32);
      $branch = mb_substr(trim((string)bval('branch')), 0, 128);
      $loc  = mb_substr(trim((string)bval('location')), 0, 255);
      if ($acc === '' || $name === '') fail('Give the agent account number and name');
      if (strlen($acc) > 64 || !preg_match('/^[A-Za-z0-9\-\/]+$/', $acc)) fail('Account number: letters and digits only');
      /* a round is a list of doors; an agent with no place is not one yet */
      if ($loc === '') fail('Give his physical location - an agent nobody can find is not in anybody\'s round');
      $branch = branch_for_recruit($u, $branch);
      $ck = db()->prepare('SELECT name FROM agents WHERE acc = ?');
      $ck->execute(array($acc));
      if ($ex = $ck->fetch()) {
        fail('Account ' . $acc . ' is already in the system as ' . $ex['name'] . ' - a recruit must be a NEW account', 409);
      }
      $ck2 = db()->prepare('SELECT bdo FROM recruits WHERE acc = ? LIMIT 1');
      $ck2->execute(array($acc));
      if ($other = $ck2->fetch()) {
        fail('Account ' . $acc . ' has already been recruited by ' . $other['bdo'] . ' - one account cannot be recruited twice', 409);
      }
      $month = open_month();
      $me = $u['username'];
      db()->prepare('INSERT INTO agents (acc, name, phone, branch, station, physical_location, act_current, act_month)
                     VALUES (?,?,?,?,?,?, "ACTIVE", ?)')
          ->execute(array($acc, $name, $phone, $branch, (string)$u['station'], $loc, $month));
      $agentId = (int)db()->lastInsertId();
      set_agent_location($agentId, $loc, $u['username'], true);
      /* his round, straight away - he brought him in */
      db()->prepare('DELETE FROM base WHERE month = ? AND agent_id = ?')->execute(array($month, $agentId));
      db()->prepare('INSERT INTO base (month, bdo, agent_id, kind) VALUES (?,?,?, "new")')
          ->execute(array($month, $me, $agentId));
      /* and his activeness: a recruit is half of that KPI */
      db()->prepare('INSERT IGNORE INTO agent_month_kpi (month, agent_id, kpi, bdo, source) VALUES (?,?, "active", ?, "bdo")')
          ->execute(array($month, $agentId, $me));
      /* the pipeline keeps the record, marked finished */
      db()->prepare('INSERT INTO recruits (bdo, name, branch, champion, phone, stage, done_at, acc, location, agent_id)
                     VALUES (?,?,?,?,?, 5, NOW(), ?,?,?)')
          ->execute(array($me, $name, $branch, '', $phone, $acc, $loc, $agentId));
      specialist_touch_report($u);
      audit($u['id'], 'recruit_direct', $acc . ' ' . $name . ' -> ' . $me);
      respond(array('ok' => true, 'agentId' => $agentId, 'acc' => $acc, 'name' => $name));
    }

    case 'recruit_pipe_list': {
      $u = require_auth();
      $all = can($u, 'targets', 'v');
      if (!$all && !can($u, 'mybase', 'v')) fail('No access', 403);
      if ($all) {
        $rows = db()->query('SELECT * FROM recruits ORDER BY id DESC LIMIT 300')->fetchAll();
      } else {
        $st = db()->prepare('SELECT * FROM recruits WHERE bdo = ? ORDER BY id DESC LIMIT 100');
        $st->execute(array($u['username']));
        $rows = $st->fetchAll();
      }
      respond(array('rows' => $rows));
    }

    /*
     * Activeness specialist's daily numbers - COMPUTED from what he actually
     * did (agent taps + forms), so the report always matches his agent list:
     *   inactiveVisited = waked + confirmed won't-return (agents he handled)
     *   waked           = wake credits on existing agents (recruits excluded)
     *   wontReturn      = agents who confirmed they will not return
     *   formsSubmitted  = new-agent forms opened in the pipeline this month
     *   recruited       = recruits that became REAL agents this month
     */
    case 'specialist_summary': {
      $u = require_auth();
      $bdo = strtolower(trim((string)($_GET['bdo'] ?? '')));
      if ($bdo === '' || !can($u, 'targets', 'v')) $bdo = $u['username'];
      if (!can($u, 'mybase', 'v') && !can($u, 'targets', 'v')) fail('No access', 403);
      $month = open_month();
      $nq = db()->prepare('SELECT agent_id FROM base WHERE month = ? AND bdo = ? AND kind = "new"');
      $nq->execute(array($month, $bdo));
      $newIds = array_map(function ($r) { return (int)$r['agent_id']; }, $nq->fetchAll());
      $recruited = count($newIds);
      $sql = 'SELECT COUNT(*) c FROM agent_month_kpi WHERE month = ? AND bdo = ? AND kpi = "active" AND source = "bdo"';
      $vals = array($month, $bdo);
      if ($newIds) {
        $sql .= ' AND agent_id NOT IN (' . implode(',', array_fill(0, count($newIds), '?')) . ')';
        $vals = array_merge($vals, $newIds);
      }
      $wq = db()->prepare($sql); $wq->execute($vals);
      $waked = (int)$wq->fetch()['c'];
      $wr = db()->prepare('SELECT COUNT(*) c FROM wont_return WHERE bdo = ? AND at LIKE ?');
      $wr->execute(array($bdo, $month . '%'));
      $wont = (int)$wr->fetch()['c'];
      $fq = db()->prepare('SELECT COUNT(*) c FROM recruits WHERE bdo = ? AND submitted_at LIKE ?');
      $fq->execute(array($bdo, $month . '%'));
      $forms = (int)$fq->fetch()['c'];
      respond(array('month' => $month, 'bdo' => $bdo, 'waked' => $waked, 'wontReturn' => $wont,
                    'inactiveVisited' => $waked + $wont, 'formsSubmitted' => $forms, 'recruited' => $recruited));
    }

    /* ============ BDO DATA CONTROL (OM / admin danger zone) ============
     * Everything a BDO filled - agent marks, typed daily reports, won't-return
     * marks, pipeline forms, shortages - can be deleted one by one or erased in
     * bulk. Scores/reports recalc automatically because they are computed live
     * from these tables.
     */
    case 'bdo_data_summary': {
      $u = require_auth(); require_manager($u);
      $bdo = strtolower(trim((string)($_GET['bdo'] ?? '')));
      if ($bdo === '') fail('Pick a BDO');
      $month = open_month();
      $c = array();
      $q = db()->prepare('SELECT COUNT(*) c FROM agent_month_kpi WHERE bdo = ? AND month = ?');
      $q->execute(array($bdo, $month)); $c['marksMonth'] = (int)$q->fetch()['c'];
      $q = db()->prepare('SELECT COUNT(*) c FROM agent_month_kpi WHERE bdo = ?');
      $q->execute(array($bdo)); $c['marksAll'] = (int)$q->fetch()['c'];
      $q = db()->prepare('SELECT COUNT(*) c FROM daily_reports WHERE bdo = ? AND month = ?');
      $q->execute(array($bdo, $month)); $c['reportsMonth'] = (int)$q->fetch()['c'];
      $q = db()->prepare('SELECT COUNT(*) c FROM daily_reports WHERE bdo = ?');
      $q->execute(array($bdo)); $c['reportsAll'] = (int)$q->fetch()['c'];
      $q = db()->prepare('SELECT COUNT(*) c FROM wont_return WHERE bdo = ?');
      $q->execute(array($bdo)); $c['wontReturn'] = (int)$q->fetch()['c'];
      $q = db()->prepare('SELECT COUNT(*) c FROM recruits WHERE bdo = ?');
      $q->execute(array($bdo)); $c['recruits'] = (int)$q->fetch()['c'];
      $q = db()->prepare('SELECT COUNT(*) c FROM float_shortages WHERE bdo = ?');
      $q->execute(array($bdo)); $c['shortages'] = (int)$q->fetch()['c'];
      $rq = db()->prepare('SELECT id, report_date, float_served, apk, note FROM daily_reports
                           WHERE bdo = ? ORDER BY report_date DESC LIMIT 31');
      $rq->execute(array($bdo));
      respond(array('bdo' => $bdo, 'month' => $month, 'counts' => $c, 'reports' => $rq->fetchAll()));
    }

    /* OM/admin deletes ONE typed daily report - the day reads as missed again. */
    case 'daily_report_delete': {
      $u = require_auth(); require_manager($u);
      $id = (int)bval('id');
      $st = db()->prepare('SELECT bdo, report_date FROM daily_reports WHERE id = ?');
      $st->execute(array($id));
      $r = $st->fetch();
      if (!$r) fail('Report not found', 404);
      db()->prepare('DELETE FROM daily_reports WHERE id = ?')->execute(array($id));
      audit($u['id'], 'daily_report_delete', $r['bdo'] . ' ' . $r['report_date']);
      respond(array('ok' => true));
    }

    /* Bulk erase of what BDOs filled (their live work only - Excel data has its
     * own eraser below). Accepts one bdo, a ticked list, or "ALL". */
    case 'bdo_data_erase': {
      $u = require_auth(); require_manager($u);
      $scope = bval('scope') === 'all' ? 'all' : 'month';
      $list = bval('bdos');
      if (!is_array($list)) $list = array((string)bval('bdo'));
      if (count($list) === 1 && strtoupper((string)$list[0]) === 'ALL') {
        $list = array();
        foreach (db()->query('SELECT username FROM users WHERE active = 1 AND role NOT IN ("superadmin","om","md")')->fetchAll() as $r) $list[] = $r['username'];
      }
      $totals = array(); $done = array();
      foreach ($list as $bdo) {
        $bdo = strtolower(trim((string)$bdo));
        if ($bdo === '' || $bdo === $u['username']) continue;
        $tu = db()->prepare('SELECT role FROM users WHERE username = ?');
        $tu->execute(array($bdo));
        $target = $tu->fetch();
        if (!$target || $target['role'] === 'superadmin') continue;
        $n = erase_bdo_data($bdo, $scope);
        foreach ($n as $k => $v) $totals[$k] = (isset($totals[$k]) ? $totals[$k] : 0) + $v;
        $done[] = $bdo;
      }
      if (!$done) fail('Nothing to erase - pick at least one member');
      audit($u['id'], 'bdo_data_erase', implode(',', $done) . ' scope=' . $scope . ' ' . json_encode($totals));
      respond(array('ok' => true, 'scope' => $scope, 'bdos' => $done, 'deleted' => $totals));
    }

    /* ============ UPLOADED EXCEL registry + erasers ============ */

    /* Every upload, newest first: date+time, label, who, how many rows. */
    case 'uploads_list': {
      $u = require_auth();
      if (!can($u, 'upload', 'v') && !is_manager($u)) fail('No access', 403);
      try {
        $rows = db()->query('SELECT id, month, week, label, by_user, rows_count, at, kind, final FROM uploads ORDER BY id DESC LIMIT 200')->fetchAll();
      } catch (Exception $e) {
        $rows = db()->query('SELECT id, month, week, label, by_user, rows_count, at FROM uploads ORDER BY id DESC LIMIT 200')->fetchAll();
      }
      respond(array('rows' => $rows));
    }

    case 'upload_label': {
      $u = require_auth(); require_manager($u);
      $id = (int)bval('id');
      $label = mb_substr(trim((string)bval('label')), 0, 160);
      if ($label === '') fail('Type a label');
      $d = db()->prepare('UPDATE uploads SET label = ? WHERE id = ?');
      $d->execute(array($label, $id));
      if (!$d->rowCount()) fail('Upload not found', 404);
      audit($u['id'], 'upload_label', 'id=' . $id . ' ' . $label);
      respond(array('ok' => true));
    }

    /* Erase ONE upload: its history rows + the ledger credits it created. The
     * month's office snapshot falls back to the latest remaining upload. */
    case 'upload_erase': {
      $u = require_auth(); require_manager($u);
      $id = (int)bval('id');
      $st = db()->prepare('SELECT * FROM uploads WHERE id = ?');
      $st->execute(array($id));
      $up = $st->fetch();
      if (!$up) fail('Upload not found', 404);
      $n = array();
      $d = db()->prepare('DELETE FROM service_history WHERE upload_id = ?');
      $d->execute(array($id)); $n['services'] = $d->rowCount();
      $d = db()->prepare('DELETE FROM agent_month_kpi WHERE upload_id = ? AND source = "upload"');
      $d->execute(array($id)); $n['marks'] = $d->rowCount();
      /* v1.95: the ticks this file cleared go back exactly as they were, and a
       * wake among them sets the agent ACTIVE again, as the tick itself did */
      try {
        $rs = db()->prepare('INSERT IGNORE INTO agent_month_kpi (month, agent_id, kpi, bdo, source, proof, proof_note, awarded_by, upload_id, at)
                             SELECT month, agent_id, kpi, bdo, source, proof, proof_note, awarded_by, upload_id, COALESCE(at, NOW())
                             FROM kpi_cleared WHERE cleared_by = ?');
        $rs->execute(array($id)); $n['restored'] = $rs->rowCount();
        db()->prepare("UPDATE agents a JOIN kpi_cleared c ON c.agent_id = a.id
                       SET a.act_current = 'ACTIVE', a.act_month = c.month
                       WHERE c.cleared_by = ? AND c.kpi = 'active' AND c.source = 'bdo'")->execute(array($id));
        db()->prepare('DELETE FROM kpi_cleared WHERE cleared_by = ?')->execute(array($id));
      } catch (Exception $e) { /* v35 not applied yet */ }
      /* the race ticks this file checked go back to waiting for a file (v1.97) */
      try {
        db()->prepare("UPDATE accel_claims SET status = 'pending', checked_upload = 0, checked_at = NULL WHERE checked_upload = ?")
            ->execute(array($id));
      } catch (Exception $e) { /* v36 not applied yet */ }
      db()->prepare('DELETE FROM uploads WHERE id = ?')->execute(array($id));
      /* office snapshot: fall back to the latest remaining upload of that month */
      $lq = db()->prepare('SELECT stats FROM uploads WHERE month = ? ORDER BY id DESC LIMIT 1');
      $lq->execute(array($up['month']));
      $last = $lq->fetch();
      if ($last) setting_set('month_stats_' . $up['month'], $last['stats']);
      else setting_del('month_stats_' . $up['month']);
      audit($u['id'], 'upload_erase', 'id=' . $id . ' ' . $up['month'] . ' "' . $up['label'] . '" ' . json_encode($n));
      respond(array('ok' => true, 'deleted' => $n, 'snapshotRestored' => (bool)$last));
    }

    /* Erase ALL Excel-derived data everywhere: history rows, upload-sourced
     * ledger credits, office snapshots, agent activeness statuses from files.
     * Agents themselves (the roster) and all BDO live work stay. */
    case 'excel_erase_all': {
      $u = require_auth(); require_manager($u);
      $n = array();
      $n['services'] = db()->exec("DELETE FROM service_history WHERE source <> 'bdo'");
      $n['marks'] = db()->exec("DELETE FROM agent_month_kpi WHERE source = 'upload'");
      /* a BDO tick a file cleared is BDO work too, and that stays (v1.95) */
      try {
        $n['restored'] = db()->exec("INSERT IGNORE INTO agent_month_kpi (month, agent_id, kpi, bdo, source, proof, proof_note, awarded_by, upload_id, at)
                                     SELECT month, agent_id, kpi, bdo, source, proof, proof_note, awarded_by, 0, COALESCE(at, NOW())
                                     FROM kpi_cleared WHERE source = 'bdo'");
        db()->exec('DELETE FROM kpi_cleared');
      } catch (Exception $e) { /* v35 not applied yet */ }
      try {
        db()->exec("UPDATE accel_claims SET status = 'pending', checked_upload = 0, checked_at = NULL");
      } catch (Exception $e) { /* v36 not applied yet */ }
      $n['uploads'] = db()->exec('DELETE FROM uploads');
      $n['snapshots'] = db()->exec("DELETE FROM app_settings WHERE name LIKE 'month\\_stats\\_%'");
      db()->exec("UPDATE agents SET act_current = '', act_prev = '', act_month = '', partner = 0");
      audit($u['id'], 'excel_erase_all', json_encode($n));
      respond(array('ok' => true, 'deleted' => $n));
    }

    /*
     * LIVE WORK OF THE DAY (OM/management): every KPI a BDO ticked today with
     * the exact TIME, plus the recruit forms, won't-return calls and typed
     * reports of that day. This is the "what is my team doing right now" feed.
     */
    case 'live_today': {
      $u = require_auth();
      /* Every member may WATCH the live board - seeing the team work is the
       * point of it. Downloading the feed stays management-only and is enforced
       * by live_export, not here. */
      if (!can($u, 'targets', 'v') && !can($u, 'reports', 'e') && !can($u, 'mybase', 'v')) fail('No access', 403);
      $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_GET['date'] ?? '')) ? $_GET['date'] : date('Y-m-d');
      /* DATE RANGE: dateFrom/dateTo span several days (defaults to the one day),
       * and the EAT hour window applies inside each day of that span. */
      $dFrom = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_GET['dateFrom'] ?? '')) ? $_GET['dateFrom'] : $date;
      $dTo = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_GET['dateTo'] ?? '')) ? $_GET['dateTo'] : $date;
      if ($dFrom > $dTo) { $tmp = $dFrom; $dFrom = $dTo; $dTo = $tmp; }
      /* optional EAT time window within the day - defaults to full day 00:00-23:59 */
      $from = preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string)($_GET['from'] ?? '')) ? $_GET['from'] : '00:00';
      $to = preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string)($_GET['to'] ?? '')) ? $_GET['to'] : '23:59';
      if ($from > $to) { $tmp = $from; $from = $to; $to = $tmp; } /* be forgiving */
      $tsFrom = $dFrom . ' ' . $from . ':00';
      $tsTo = $dTo . ' ' . $to . ':59';
      /* when the span covers several days, also keep each day inside the window */
      $hourClause = ($dFrom === $dTo) ? '' : ' AND TIME(%s) BETWEEN ? AND ?';
      $hourVals = ($dFrom === $dTo) ? array() : array($from . ':00', $to . ':59');

      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $n) $names[$n['username']] = $n['name'];

      /* live agent ticks with their timestamps (inside the chosen EAT window) */
      $q = db()->prepare('SELECT k.at, k.bdo, k.kpi, k.proof, k.proof_note,
                                 a.acc, a.name AS agent, a.branch, a.station, a.physical_location
                          FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                          WHERE k.at BETWEEN ? AND ? AND k.source = "bdo"' .
                          sprintf($hourClause, 'k.at') . '
                          ORDER BY k.at DESC');
      $q->execute(array_merge(array($tsFrom, $tsTo), $hourVals));
      $marks = array(); $perBdo = array(); $perKpi = array('served'=>0,'visit'=>0,'apk'=>0,'active'=>0);
      /* how many HIGH EARNERS were served, per band - the money view of the day */
      $bandServed = array('A'=>0,'B'=>0,'C'=>0,'D'=>0,'E'=>0,'F'=>0);
      foreach ($q->fetchAll() as $r) {
        $r['bdoName'] = isset($names[$r['bdo']]) ? $names[$r['bdo']] : $r['bdo'];
        $r['time'] = substr((string)$r['at'], 11, 5);
        $r['date'] = substr((string)$r['at'], 0, 10);
        $r['hasProof'] = ($r['proof'] !== '' || $r['proof_note'] !== '');
        $r['band'] = he_band($r['acc']);
        unset($r['proof'], $r['proof_note']);
        $marks[] = $r;
        if (!isset($perBdo[$r['bdo']])) $perBdo[$r['bdo']] = array('bdo'=>$r['bdo'], 'name'=>$r['bdoName'], 'served'=>0,'visit'=>0,'apk'=>0,'active'=>0,'total'=>0,
                                                                   'bandA'=>0,'bandB'=>0,'bandC'=>0,'bandD'=>0,'bandE'=>0);
        if (isset($perBdo[$r['bdo']][$r['kpi']])) { $perBdo[$r['bdo']][$r['kpi']]++; $perBdo[$r['bdo']]['total']++; }
        if (isset($perKpi[$r['kpi']])) $perKpi[$r['kpi']]++;
        if ($r['kpi'] === 'served') {
          $bandServed[$r['band']]++;
          if ($r['band'] !== 'F') $perBdo[$r['bdo']]['band' . $r['band']]++;
        }
      }

      /* new-agent forms opened inside the window */
      $rq = db()->prepare('SELECT bdo, name, branch, champion, stage, submitted_at FROM recruits
                           WHERE submitted_at BETWEEN ? AND ?' . sprintf($hourClause, 'submitted_at') . ' ORDER BY submitted_at DESC');
      $rq->execute(array_merge(array($tsFrom, $tsTo), $hourVals));
      $recruits = $rq->fetchAll();
      foreach ($recruits as &$rr) { $rr['time'] = substr((string)$rr['submitted_at'], 11, 5); $rr['bdoName'] = isset($names[$rr['bdo']]) ? $names[$rr['bdo']] : $rr['bdo']; }
      unset($rr);

      /* agents confirmed they will not return, inside the window */
      $wq = db()->prepare('SELECT w.bdo, w.note, w.at, a.acc, a.name AS agent, a.branch, a.station
                           FROM wont_return w JOIN agents a ON a.id = w.agent_id
                           WHERE w.at BETWEEN ? AND ?' . sprintf($hourClause, 'w.at') . ' ORDER BY w.at DESC');
      $wq->execute(array_merge(array($tsFrom, $tsTo), $hourVals));
      $wont = $wq->fetchAll();
      foreach ($wont as &$ww) { $ww['time'] = substr((string)$ww['at'], 11, 5); $ww['bdoName'] = isset($names[$ww['bdo']]) ? $names[$ww['bdo']] : $ww['bdo']; }
      unset($ww);

      /* typed daily reports keep the full-day view (they land once per day) */
      $dq = db()->prepare('SELECT bdo, float_served, apk, created_at FROM daily_reports WHERE report_date BETWEEN ? AND ?');
      $dq->execute(array($dFrom, $dTo));
      $reports = $dq->fetchAll();
      foreach ($reports as &$dd) { $dd['time'] = substr((string)$dd['created_at'], 11, 5); $dd['bdoName'] = isset($names[$dd['bdo']]) ? $names[$dd['bdo']] : $dd['bdo']; }
      unset($dd);

      usort($perBdo, function ($a, $b) { return $b['total'] - $a['total']; });
      respond(array('date' => $date, 'dateFrom' => $dFrom, 'dateTo' => $dTo,
                    'from' => $from, 'to' => $to, 'now' => date('H:i'),
                    'marks' => $marks, 'perBdo' => array_values($perBdo), 'perKpi' => $perKpi,
                    'bandServed' => $bandServed,
                    'recruits' => $recruits, 'wontReturn' => $wont, 'reports' => $reports));
    }

    /* ============ WON'T-RETURN list (deletion candidates) ============
     * The specialist contacted the agent and the agent CONFIRMED he will not
     * return to work. Marked agents feed the OM's deletion-discussion report.
     */
    case 'wont_return_toggle': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $agentId = (int)bval('agentId');
      $ag = db()->prepare('SELECT id, name FROM agents WHERE id = ?');
      $ag->execute(array($agentId));
      if (!($agent = $ag->fetch())) fail('Agent not found', 404);
      $ex = db()->prepare('SELECT bdo FROM wont_return WHERE agent_id = ?');
      $ex->execute(array($agentId));
      if ($row = $ex->fetch()) {
        if ($row['bdo'] !== $u['username'] && !can($u, 'agents', 'e')) fail('Marked by ' . $row['bdo'] . ' - only he or the OM can remove it', 403);
        db()->prepare('DELETE FROM wont_return WHERE agent_id = ?')->execute(array($agentId));
        specialist_touch_report($u);
        audit($u['id'], 'wont_return_unmark', $agent['name']);
        respond(array('ok' => true, 'marked' => false));
      }
      $note = mb_substr(trim((string)bval('note')), 0, 255);
      /*
       * THE REASON IS THE POINT. Marking a man gone is a deletion in all but
       * name, and a deletion with no reason beside it cannot be reviewed, or
       * argued with, or learned from. What he actually said - 'I have closed
       * the shop and moved' - is worth more to the office than the tick.
       */
      if ($note === '') fail('Write why he is not coming back - his own words if he gave them');
      db()->prepare('INSERT INTO wont_return (agent_id, bdo, note) VALUES (?,?,?)')->execute(array($agentId, $u['username'], $note));
      specialist_touch_report($u);
      audit($u['id'], 'wont_return_mark', $agent['name'] . ($note !== '' ? ' - ' . $note : ''));
      respond(array('ok' => true, 'marked' => true));
    }

    /* ============ HIGH-EARNER PRIORITY LIST ============
     * The OM uploads agents ranked by commission. Whoever is still NOT served
     * this month (checked LIVE against the ledger, so every weekly upload or
     * BDO tap updates it) shows on the BDOs' priority list in bands:
     *   A >2,000,000 | B >1,000,000 | C >500,000 | D >100,000 | E >50,000
     */
    case 'high_earners_upload': {
      $u = require_auth(); require_manager($u);
      $rows = bval('rows', array());
      if (!is_array($rows) || !count($rows)) fail('No rows provided');
      db()->exec('DELETE FROM high_earners'); /* replace-all: the list IS the upload */
      $ins = db()->prepare('INSERT INTO high_earners (acc, name, commission, station, by_user) VALUES (?,?,?,?,?)
                            ON DUPLICATE KEY UPDATE name=VALUES(name), commission=VALUES(commission), station=VALUES(station), by_user=VALUES(by_user)');
      $n = 0;
      foreach ($rows as $raw) {
        $idx = row_index($raw);
        $acc = trim((string)pick($idx, array('AGENT ACC','Agent Account','account','acc','agentacc')));
        if ($acc === '') continue;
        $com = (int)num(pick($idx, array('SA Commission','commission','sacommission','Commission Amount','amount')));
        if ($com <= 50000) continue; /* below band E - not a priority */
        $ins->execute(array($acc,
          trim((string)pick($idx, array('AgentName','Agent Name','name'))),
          $com,
          strtoupper(trim((string)pick($idx, array('SA STATION','Station','sastation','kituo','region')))),
          $u['username']));
        $n++;
      }
      if (!$n) fail('No usable rows (need Agent Account + Commission above 50,000)');
      audit($u['id'], 'high_earners_upload', $n . ' agents');
      respond(array('ok' => true, 'count' => $n));
    }

    case 'high_earners_get': {
      $u = require_auth();
      if (!can($u, 'mybase', 'v') && !can($u, 'agents', 'v')) fail('No access', 403);
      $month = open_month();
      $station = strtoupper(trim((string)($_GET['station'] ?? '')));
      $stations = array();
      foreach (db()->query('SELECT DISTINCT station FROM high_earners ORDER BY station')->fetchAll() as $r) {
        if ($r['station'] !== '') $stations[] = $r['station'];
      }
      $stations = perf_stations_filter($stations, $month);
      $sql = 'SELECT h.acc, h.name AS he_name, h.commission, h.station,
                     a.id AS agent_id, a.name AS agent_name, a.phone, a.branch, a.physical_location,
                     (k.agent_id IS NOT NULL) AS served
              FROM high_earners h
              LEFT JOIN agents a ON a.acc = h.acc
              LEFT JOIN agent_month_kpi k ON k.agent_id = a.id AND k.month = ? AND k.kpi = "served"';
      $vals = array($month);
      $sql .= ' WHERE 1' . perf_station_sql('h', $month);
      if ($station !== '') { $sql .= ' AND h.station = ?'; $vals[] = $station; }
      $sql .= ' ORDER BY h.commission DESC';
      $q = db()->prepare($sql);
      $q->execute($vals);
      /* Commission amounts are for MANAGEMENT eyes only. A field user (BDO)
       * gets the band letter (LIST A/B/C/D/E) and nothing else - the exact
       * figure never leaves the server for him. */
      $showMoney = is_manager($u);
      $bands = array('A' => array(), 'B' => array(), 'C' => array(), 'D' => array(), 'E' => array());
      $servedCount = 0; $total = 0;
      foreach ($q->fetchAll() as $r) {
        $total++;
        if ((int)$r['served']) { $servedCount++; continue; } /* only the NOT-served show */
        $c = (float)$r['commission'];
        $band = $c > 2000000 ? 'A' : ($c > 1000000 ? 'B' : ($c > 500000 ? 'C' : ($c > 100000 ? 'D' : 'E')));
        $row = array(
          'acc' => $r['acc'], 'name' => ($r['agent_name'] !== null && $r['agent_name'] !== '') ? $r['agent_name'] : $r['he_name'],
          'station' => $r['station'],
          'agentId' => $r['agent_id'] !== null ? (int)$r['agent_id'] : 0,
          'phone' => (string)$r['phone'], 'branch' => (string)$r['branch'],
          'location' => (string)$r['physical_location'],
        );
        if ($showMoney) $row['commission'] = (float)$r['commission'];
        $bands[$band][] = $row;
      }
      respond(array('month' => $month, 'station' => $station, 'stations' => $stations,
                    'bands' => $bands, 'total' => $total, 'servedAlready' => $servedCount,
                    'showMoney' => $showMoney));
    }

    /* ============ BDO SAVED PLACES (route dropdown) ============ */
    case 'places_get': {
      $u = require_auth(); require_perm($u, 'mybase', 'v');
      $st = db()->prepare('SELECT id, place FROM bdo_places WHERE bdo = ? ORDER BY place');
      $st->execute(array($u['username']));
      respond(array('rows' => $st->fetchAll()));
    }

    case 'place_save': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $p = mb_substr(trim((string)bval('place')), 0, 160);
      if ($p === '') fail('Type the place name');
      db()->prepare('INSERT IGNORE INTO bdo_places (bdo, place) VALUES (?,?)')->execute(array($u['username'], $p));
      respond(array('ok' => true));
    }

    case 'place_delete': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      db()->prepare('DELETE FROM bdo_places WHERE id = ? AND bdo = ?')->execute(array((int)bval('id'), $u['username']));
      respond(array('ok' => true));
    }

    /* OM: every agent in one workbook, ONE SHEET PER BDO (who serves him). */
    case 'agents_export_all': {
      $u = require_auth(); require_manager($u);
      $month = open_month();
      /* who "owns" each agent: the BDO who served him this month, else his base row */
      $own = array();
      $bq = db()->prepare('SELECT agent_id, bdo FROM base WHERE month = ?');
      $bq->execute(array($month));
      foreach ($bq->fetchAll() as $r) $own[(int)$r['agent_id']] = $r['bdo'];
      $sq = db()->prepare('SELECT agent_id, bdo FROM agent_month_kpi WHERE month = ? AND kpi = "served"');
      $sq->execute(array($month));
      foreach ($sq->fetchAll() as $r) $own[(int)$r['agent_id']] = $r['bdo'];

      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $n) $names[$n['username']] = $n['name'];

      $station = isset($_GET['station']) ? strtoupper(trim((string)$_GET['station'])) : station_scope($u);
      $sql = 'SELECT id, acc, name, phone, branch, station, physical_location FROM agents WHERE 1'
           . perf_station_sql('agents', $month);
      $vals = array();
      if ($station !== '') { $sql .= ' AND station = ?'; $vals[] = $station; }
      $sql .= ' ORDER BY name';
      $q = db()->prepare($sql);
      $q->execute($vals);
      $rows = array();
      foreach ($q->fetchAll() as $r) {
        $id = (int)$r['id'];
        /* the branch decides whose sheet he is on; a branch nobody holds
         * falls back to the old owner, and nobody at all is Unallocated */
        $bo = branch_owner($r['branch']);
        $b = $bo !== '' ? $bo : (isset($own[$id]) ? $own[$id] : 'unassigned');
        if ($b === 'unassigned' || $b === 'partners') $b = 'unassigned';
        $rows[] = array(
          'bdo' => $b, 'bdoName' => $b === 'unassigned' ? 'Unallocated branches' : (isset($names[$b]) ? $names[$b] : $b),
          'acc' => $r['acc'], 'name' => $r['name'], 'phone' => $r['phone'],
          'branch' => $r['branch'], 'station' => $r['station'],
          'location' => $r['physical_location'], 'band' => he_band($r['acc']),
        );
      }
      audit($u['id'], 'agents_export', count($rows) . ' agents');
      respond(array('month' => $month, 'rows' => $rows));
    }

    /* ============ FLAG REVIEW ============
     * A flagged BDO answers for himself: he CONFIRMS the flag or DISPUTES it
     * with a reason. His answer rides along in the OM's flag report. The KPI
     * credit is never changed by his answer - only the OM decides. */
    case 'my_flags': {
      $u = require_auth(); require_perm($u, 'mybase', 'v');
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $st = db()->prepare("SELECT f.id, f.kpi, f.detail, f.at, f.bdo_response, f.bdo_note, f.responded_at,
                                  k.at AS kpi_at, a.acc, a.name AS agent, a.branch
                           FROM flags f LEFT JOIN agents a ON a.id = f.agent_id
                           LEFT JOIN agent_month_kpi k
                             ON k.month = f.month AND k.agent_id = f.agent_id
                            AND k.kpi = f.kpi AND k.source = 'bdo'
                           WHERE f.month = ? AND f.bdo = ?
                           ORDER BY (f.bdo_response = '') DESC, f.id DESC");
      $st->execute(array($month, $u['username']));
      $rows = $st->fetchAll();
      $pending = 0;
      foreach ($rows as $r) if ($r['bdo_response'] === '') $pending++;
      respond(array('month' => $month, 'rows' => $rows, 'pending' => $pending));
    }

    case 'flag_respond': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      /* A FLAG IS THE OM'S TO JUDGE. An officer sees the flags against him;
       * he does not answer, dispute or otherwise change them. */
      if (!is_manager($u)) fail('Flags are reviewed by the OM', 403);
      $id = (int)bval('id');
      $resp = bval('response') === 'DISPUTED' ? 'DISPUTED' : 'CONFIRMED';
      $note = mb_substr(trim((string)bval('note')), 0, 255);
      if ($resp === 'DISPUTED' && $note === '') fail('Write why you disagree - the OM reads this');
      $st = db()->prepare('SELECT bdo FROM flags WHERE id = ?');
      $st->execute(array($id));
      $f = $st->fetch();
      if (!$f) fail('Flag not found', 404);
      if ($f['bdo'] !== $u['username']) fail('That flag is not yours', 403);
      db()->prepare('UPDATE flags SET bdo_response = ?, bdo_note = ?, responded_at = NOW() WHERE id = ?')
          ->execute(array($resp, $note, $id));
      audit($u['id'], 'flag_respond', 'id=' . $id . ' ' . $resp);
      respond(array('ok' => true, 'response' => $resp));
    }

    /* A BDO's OWN live day - read-only motivation feed on his dashboard. */
    case 'my_live_today': {
      $u = require_auth(); require_perm($u, 'mybase', 'v');
      $q = db()->prepare('SELECT k.at, k.kpi, a.name AS agent, a.acc
                          FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                          WHERE DATE(k.at) = CURDATE() AND k.source = "bdo" AND k.bdo = ?
                          ORDER BY k.at DESC LIMIT 100');
      $q->execute(array($u['username']));
      $marks = array(); $per = array('served'=>0,'visit'=>0,'apk'=>0,'active'=>0);
      foreach ($q->fetchAll() as $r) {
        $r['time'] = substr((string)$r['at'], 11, 5);
        $r['band'] = he_band($r['acc']);
        unset($r['at']);
        $marks[] = $r;
        if (isset($per[$r['kpi']])) $per[$r['kpi']]++;
      }
      /* HIGH EARNERS he served today / this week / this month, per band - the
       * scoreboard that actually reflects the value of his day. */
      $spans = array(
        'day' => array(date('Y-m-d'), date('Y-m-d')),
        'week' => array(date('Y-m-d', strtotime('monday this week')), date('Y-m-d', strtotime('sunday this week'))),
        'month' => array(date('Y-m') . '-01', date('Y-m-t')),
      );
      $bands = array();
      $bq = db()->prepare('SELECT a.acc FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                           WHERE k.source = "bdo" AND k.bdo = ? AND k.kpi = "served" AND DATE(k.at) BETWEEN ? AND ?');
      foreach ($spans as $key => $sp) {
        $bq->execute(array($u['username'], $sp[0], $sp[1]));
        $b = array('A'=>0,'B'=>0,'C'=>0,'D'=>0,'E'=>0,'F'=>0,'total'=>0,'highTotal'=>0);
        foreach ($bq->fetchAll() as $r) {
          $bd = he_band($r['acc']);
          $b[$bd]++; $b['total']++;
          if ($bd !== 'F') $b['highTotal']++;
        }
        $bands[$key] = $b;
      }
      /* THE WHOLE TEAM'S DAY, beside his own. Seeing the office total climb -
       * and where he sits in it - is what turns a quiet morning into a race.
       * Counts only, no money and no other BDO's agent names. */
      $tq = db()->prepare("SELECT bdo, kpi, COUNT(*) n FROM agent_month_kpi
                           WHERE DATE(at) = CURDATE() AND source = 'bdo'
                             AND bdo NOT IN ('partners','unassigned')
                           GROUP BY bdo, kpi");
      $tq->execute();
      $teamPer = array('served'=>0,'visit'=>0,'apk'=>0,'active'=>0);
      $byBdo = array();
      foreach ($tq->fetchAll() as $r) {
        if (isset($teamPer[$r['kpi']])) $teamPer[$r['kpi']] += (int)$r['n'];
        if (!isset($byBdo[$r['bdo']])) $byBdo[$r['bdo']] = 0;
        $byBdo[$r['bdo']] += (int)$r['n'];
      }
      $teamTotal = array_sum($teamPer);
      $mine = array_sum($per);
      /* where he stands today: 1 = most done. Ties share the better place. */
      $rank = 1;
      foreach ($byBdo as $b => $n) if ($b !== $u['username'] && $n > $mine) $rank++;
      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $n2) $names[$n2['username']] = $n2['name'];
      arsort($byBdo);
      $top = null;
      foreach ($byBdo as $b => $n) { $top = array('name' => isset($names[$b]) ? $names[$b] : $b, 'total' => $n, 'me' => ($b === $u['username'])); break; }

      /*
       * IDLE WATCH: how long since he last recorded ANY KPI.
       *
       * Counted in his own WORKING days, not raw clock hours - a man who worked
       * hard on Saturday and has Sunday off must not be accused on Monday
       * morning. The alert fires when more than 24 hours have passed AND at
       * least one of his working days went by without a single tap.
       */
      $lq = db()->prepare("SELECT MAX(at) AS last_at FROM agent_month_kpi WHERE source = 'bdo' AND bdo = ?");
      $lq->execute(array($u['username']));
      $lastAt = $lq->fetch()['last_at'];
      $work = working_days_for($u);
      $idleHours = null; $missedDays = 0;
      $todayIsWorking = !empty($work[(int)date('N')]);
      $nothingToday = (array_sum($per) === 0);
      if ($lastAt) {
        $idleHours = (int)floor((time() - strtotime($lastAt)) / 3600);
        /* WHOLE working days that went by between his last tap and today */
        $d = strtotime(date('Y-m-d', strtotime($lastAt)) . ' +1 day');
        $today = strtotime(date('Y-m-d'));
        while ($d < $today) {
          if (!empty($work[(int)date('N', $d)])) $missedDays++;
          $d = strtotime('+1 day', $d);
        }
        /* Today counts as missed too - but only from midday. Otherwise a man
         * who worked late on Saturday is accused at 8am on Monday before he has
         * had a chance to start. Past noon on a working day with nothing on the
         * board is a fair thing to raise. */
        if ($todayIsWorking && $nothingToday && (int)date('G') >= 12) $missedDays++;
      }
      $idle = array(
        'lastAt' => $lastAt ? substr($lastAt, 0, 16) : '',
        'hours' => $idleHours,
        'missedWorkingDays' => $missedDays,
        'never' => !$lastAt,
        'alert' => (!$lastAt) || ($idleHours > 24 && $missedDays >= 1),
      );

      respond(array('date' => date('Y-m-d'), 'now' => date('H:i'), 'marks' => $marks,
                    'perKpi' => $per, 'bands' => $bands, 'idle' => $idle,
                    'team' => array('perKpi' => $teamPer, 'total' => $teamTotal,
                                    'workers' => count($byBdo), 'myRank' => $rank,
                                    'myTotal' => $mine, 'top' => $top)));
    }

    case 'wont_return_list': {
      $u = require_auth();
      if (!can($u, 'targets', 'v') && !can($u, 'mybase', 'v')) fail('No access', 403);
      $rows = db()->query('SELECT w.agent_id, w.bdo, w.note, w.at, a.acc, a.name, a.phone, a.branch,
                                  a.physical_location, a.act_current, a.act_prev
                           FROM wont_return w JOIN agents a ON a.id = w.agent_id
                           ORDER BY w.id DESC LIMIT 500')->fetchAll();
      respond(array('rows' => $rows));
    }

    /*
     * OM downloads BDO performance for ANY date range with the KPIs he picks.
     * Dated sources: KPI marks (ledger `at`) + typed daily reports (float/APK).
     * APK applies the same max(marks, typed) rule as the monthly score.
     */
    case 'bdo_range_report': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      $from = (string)($_GET['from'] ?? '');
      $to = (string)($_GET['to'] ?? '');
      if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) || $from > $to) {
        fail('Pick a valid date range');
      }
      $want = array();
      foreach (explode(',', (string)($_GET['kpis'] ?? '')) as $k) {
        $k = trim($k);
        if (in_array($k, array('served', 'float', 'visits', 'apk', 'activeness', 'reports'), true)) $want[$k] = true;
      }
      if (!$want) fail('Pick at least one KPI');
      $rows = array(); $bdoUsers = array();
      $bq = db()->query('SELECT username, name, working_days FROM users WHERE active = 1 AND role NOT IN ("superadmin","md","om") ORDER BY username');
      foreach ($bq->fetchAll() as $b) {
        $bdoUsers[$b['username']] = $b;
        $rows[$b['username']] = array('bdo' => $b['username'], 'name' => $b['name'],
          'served' => 0, 'float' => 0, 'visits' => 0, 'apkMarks' => 0, 'apkTyped' => 0, 'activeness' => 0,
          'reported' => 0, 'missed' => 0, 'late' => 0);
      }
      $lq = db()->prepare('SELECT bdo, kpi, COUNT(*) n FROM agent_month_kpi
                           WHERE DATE(at) BETWEEN ? AND ? GROUP BY bdo, kpi');
      $lq->execute(array($from, $to));
      $map = array('served' => 'served', 'visit' => 'visits', 'apk' => 'apkMarks', 'active' => 'activeness');
      foreach ($lq->fetchAll() as $r) {
        if (isset($rows[$r['bdo']], $map[$r['kpi']])) $rows[$r['bdo']][$map[$r['kpi']]] = (int)$r['n'];
      }
      $dq = db()->prepare('SELECT bdo, COALESCE(SUM(float_served),0) f, COALESCE(SUM(apk),0) a
                           FROM daily_reports WHERE report_date BETWEEN ? AND ? GROUP BY bdo');
      $dq->execute(array($from, $to));
      foreach ($dq->fetchAll() as $r) {
        if (!isset($rows[$r['bdo']])) continue;
        $rows[$r['bdo']]['float'] = (float)$r['f'];
        $rows[$r['bdo']]['apkTyped'] = (int)$r['a'];
      }
      $sq = db()->prepare('SELECT bdo, COALESCE(SUM(float_served),0) f FROM service_history
                           WHERE date <> "" AND date BETWEEN ? AND ? GROUP BY bdo');
      $sq->execute(array($from, $to));
      foreach ($sq->fetchAll() as $r) {
        if (isset($rows[$r['bdo']])) $rows[$r['bdo']]['float'] += (float)$r['f'];
      }

      /* Daily-report discipline: which working days he SENT a report and which
       * he MISSED (per his working-days config), plus how many arrived late. */
      if (isset($want['reports'])) {
        $sent = array(); /* bdo => set of report dates */
        $rq = db()->prepare('SELECT bdo, report_date, created_at FROM daily_reports WHERE report_date BETWEEN ? AND ?');
        $rq->execute(array($from, $to));
        foreach ($rq->fetchAll() as $r) {
          if (!isset($rows[$r['bdo']])) continue;
          $sent[$r['bdo']][$r['report_date']] = true;
          if (substr($r['created_at'], 0, 10) > $r['report_date']) $rows[$r['bdo']]['late']++;
        }
        $lastDay = min($to, date('Y-m-d')); /* no "missed" for days that have not happened */
        foreach ($bdoUsers as $uname => $bu) {
          $wd = working_days_for($bu);
          $reported = 0; $missed = 0;
          for ($d = strtotime($from); $d <= strtotime($lastDay); $d += 86400) {
            $day = date('Y-m-d', $d);
            $has = isset($sent[$uname][$day]);
            if ($has) $reported++;
            elseif (isset($wd[(int)date('N', $d)])) $missed++;
          }
          $rows[$uname]['reported'] = $reported;
          $rows[$uname]['missed'] = $missed;
        }
      }
      $out = array();
      foreach ($rows as $r) {
        $line = array('bdo' => $r['bdo'], 'name' => $r['name']);
        if (isset($want['served'])) $line['served'] = $r['served'];
        if (isset($want['float'])) $line['float'] = $r['float'];
        if (isset($want['visits'])) $line['visits'] = $r['visits'];
        if (isset($want['apk'])) $line['apk'] = max($r['apkMarks'], $r['apkTyped']);
        if (isset($want['activeness'])) $line['activeness'] = $r['activeness'];
        if (isset($want['reports'])) {
          $line['reported'] = $r['reported'];
          $line['missed'] = $r['missed'];
          $line['late'] = $r['late'];
        }
        $out[] = $line;
      }
      audit($u['id'], 'range_report', $from . '..' . $to . ' ' . implode(',', array_keys($want)));
      respond(array('from' => $from, 'to' => $to, 'kpis' => array_keys($want), 'rows' => $out));
    }

    /*
     * Reverse a KPI mark. A BDO may undo his OWN live mark (accidental click);
     * the OM (agents.edit) may reverse ANY mark. Only 'bdo'-source marks are
     * reversible - statuses that came from the uploaded file are changed by
     * re-uploading. The reversal is visible to everyone.
     */
    case 'kpi_unmark': {
      $u = require_auth();
      /* is_manager(), NOT can(agents,e): a BDO who was granted agents-edit in
       * Access Control must still never overturn a colleague's work. */
      $isOM = is_manager($u);
      if (!$isOM && !can($u, 'mybase', 'e')) fail('No access', 403);
      $agentId = (int)bval('agentId');
      $kpi = (string)bval('kpi');
      if (!in_array($kpi, array('served', 'visit', 'apk', 'active'), true)) fail('Unknown KPI');
      $month = open_month();
      /* age computed IN SQL so the PHP and DB clocks can never disagree */
      $chk = db()->prepare('SELECT bdo, source, TIMESTAMPDIFF(SECOND, at, NOW()) AS age
                            FROM agent_month_kpi WHERE month = ? AND agent_id = ? AND kpi = ?');
      $chk->execute(array($month, $agentId, $kpi));
      $row = $chk->fetch();
      if (!$row) fail('Nothing to reverse', 404);
      /* reversing a flagged mark would make the flag disappear with it - that
       * is changing the flag, and only the OM does that */
      if (!$isOM) {
        $fq0 = db()->prepare('SELECT 1 FROM flags WHERE month = ? AND agent_id = ? AND kpi = ? AND bdo = ?');
        $fq0->execute(array($month, $agentId, $kpi, $row['bdo']));
        if ($fq0->fetch()) fail('This mark is flagged - only the OM can change it', 403);
      }
      /* Permission ladder for reversing a KPI tick:
       *  - OM (agents.edit): can overturn ANY tick, any source, no time limit.
       *  - a BDO: can overturn his OWN live (bdo-source) mark within 6 hours,
       *    OR an UNCLAIMED tick at any time - so he can take it over and do the
       *    agent himself.
       *  - a BDO can NEVER touch a FELLOW BDO's mark. Only the OM can.
       *
       * "partners" and "unassigned" both mean the SAME thing: the file reported
       * a positive result with no BDO named on that row. Neither is a person, so
       * neither is anyone's work to protect. A BDO who really did that visit was
       * previously locked out ("a partner woke the agent" with no way to correct
       * it) - he can now claim it, and the month-wide reconciliation still checks
       * his claim against the file, so he cannot take credit the file denies. */
      $mineOwn = ($row['source'] === 'bdo' && $row['bdo'] === $u['username']);
      /* 'unassigned' is nobody. 'partners' is somebody - the office record says
       * the partner did this work, and taking SERVING off the partner is the
       * OM's call, the same call kpi_mark now reserves to him. Visits, APK and
       * activeness stay claimable: none of them moves an agent between rounds
       * or feeds the serving figure the commission is settled on. */
      $orphan = ($row['bdo'] === 'unassigned'
                 || ($row['bdo'] === 'partners' && $kpi !== 'served'));
      if (!$isOM) {
        if (!$orphan && $row['bdo'] !== $u['username']) {
          fail('That belongs to ' . $row['bdo'] . ' - only the OM can overturn it', 403);
        }
        if (!$mineOwn && !$orphan) {
          fail('This status came from the uploaded file - only the OM can overturn it', 400);
        }
        if ($mineOwn && (int)$row['age'] > 6 * 3600) {
          fail('Your 6-hour correction window has passed - ask your OM to reverse it', 403);
        }
      }

      db()->prepare('DELETE FROM agent_month_kpi WHERE month = ? AND agent_id = ? AND kpi = ?')->execute(array($month, $agentId, $kpi));
      if ($kpi === 'served') {
        /* live serve: remove his bdo service row.
         * file serve: only the OM overturning may delete the FILE's own row -
         * that is the office record the month's totals are built from. When a
         * BDO merely CLAIMS an unnamed ("partners") row, the file's record must
         * survive, or the take-over would erase the very evidence that the
         * partner served the agent - and with it the receipt requirement and
         * the flag that are supposed to follow the claim. */
        if ($row['source'] === 'bdo') {
          db()->prepare('DELETE FROM service_history WHERE month = ? AND agent_id = ? AND bdo = ? AND source = "bdo"')->execute(array($month, $agentId, $row['bdo']));
        } elseif ($isOM) {
          db()->prepare('DELETE FROM service_history WHERE month = ? AND agent_id = ? AND bdo = ?')->execute(array($month, $agentId, $row['bdo']));
        }
      }
      if ($kpi === 'active') {
        /* back to what the office last said about him - not INACTIVE by
         * default: an agent with no status keeps none (v1.95) */
        db()->prepare('UPDATE agents SET act_current = ?, act_month = ? WHERE id = ?')
            ->execute(array(act_status_before_wake($agentId, $month), $month, $agentId));
      }
      audit($u['id'], 'kpi_unmark', $u['username'] . ' reversed ' . $kpi . ' agent=' . $agentId . ' (was ' . $row['bdo'] . ')');
      respond(array('ok' => true, 'kpi' => $kpi, 'reversedFrom' => $row['bdo']));
    }

    /* ================= WEEKLY UPLOAD (rows parsed in the browser) ================= */

    case 'upload_weekly': {
      $u = require_auth();
      rate_limit($u['username'], 'upload', 12, 300);        /* imports are heavy */ require_perm($u, 'upload', 'e');
      $rows = bval('rows', array());
      if (!is_array($rows) || !count($rows)) fail('No rows provided');
      $month = preg_match('/^\d{4}-\d{2}$/', (string)bval('month')) ? bval('month') : open_month();
      if (month_status($month) === 'CLOSED') fail('Month ' . $month . ' is closed');
      /* the column holds 40 (v33); never let a long label sink the upload */
      $week = mb_substr(trim((string)bval('week')), 0, 40);
      $globalBdo = strtolower(trim((string)bval('bdo')));

      $userByName = array(); $userByKey = array();
      foreach (db()->query('SELECT username, name, role FROM users')->fetchAll() as $r) {
        $userByKey[$r['username']] = $r;
        $userByName[strtolower($r['name'])] = $r['username'];
      }
      $created = array(); $bdos = array(); $served = 0; $agents = 0;

      $findAgent = db()->prepare('SELECT id FROM agents WHERE acc = ?');
      $insAgent = db()->prepare('INSERT INTO agents (acc, name, phone, branch, physical_location, partner, station) VALUES (?,?,?,?,?,?,?)');
      /* loc_by/loc_at come FIRST: MySQL assigns left to right, so they still
       * see the old location. A file that changes it is stamped as the file. */
      $updAgent = db()->prepare('UPDATE agents SET
          loc_at = IF(? <> "" AND ? <> physical_location, NOW(), loc_at),
          loc_by = IF(? <> "" AND ? <> physical_location, "file", loc_by),
          name = IF(? = "", name, ?), phone = IF(? = "", phone, ?), branch = IF(? = "", branch, ?),
          physical_location = IF(? = "", physical_location, ?), partner = ?, station = IF(? = "", station, ?) WHERE id = ?');
      $insSvc = db()->prepare('INSERT INTO service_history
          (agent_id, bdo, month, week, date, time, odk, apk, float_served, activeness, sa_commission, served_status,
           wd_target, wd_txn, campaign, source, upload_id, act_prev, act_cur)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, "weekly", ?, ?, ?)');
      /*
       * WHAT KIND OF FILE IS THIS?
       *
       *   performance - the weekly/monthly result file. The ONLY kind that
       *                 scores anybody: it writes office totals, gives KPI
       *                 credits and raises flags.
       *   fixed       - the monthly DATABASE baseline. Every agent with his
       *                 standing status: nobody served, no visits, no float,
       *                 activeness and APK as they are. It refreshes the agent
       *                 database and the activeness/APK baseline and NOTHING
       *                 else - no credits, no office totals, and above all no
       *                 flags, so a baseline that lands late cannot accuse a
       *                 BDO who has already been out serving all week.
       *   priority    - the older base-seeding file (kept working).
       *   location    - physical locations only; touches no KPI at all.
       */
      $mode = strtolower(trim((string)bval('mode')));
      if (!in_array($mode, array('performance', 'fixed', 'priority', 'location'), true)) $mode = 'performance';
      $scoring = ($mode === 'performance');
      /* everything that is not the performance file behaves like the old
       * priority seed: agents in, judgement out */
      $priorityMode = !$scoring;
      $kind = ($mode === 'priority') ? 'priority' : ($mode === 'fixed' ? 'fixed' : 'uploaded');
      /* base writes go through base_assign(): one owner per agent, and a file
       * never takes an agent off the officer who actually served him */
      /* An officer the file names but the app has never seen gets an account -
       * but a LOCKED one, with a password nobody knows, not a live login on a
       * fixed password written into the source. The OM activates him and sets
       * his credentials from Admin. */
      $insUser = db()->prepare('INSERT INTO users (username, role, name, password_hash, active) VALUES (?, "bdo", ?, ?, 0)');
      $insKpi = db()->prepare("INSERT IGNORE INTO agent_month_kpi (month, agent_id, kpi, bdo, source, upload_id) VALUES (?,?,?,?, 'upload', ?)");
      $insFlag = db()->prepare('INSERT IGNORE INTO flags (month, agent_id, bdo, kpi, detail) VALUES (?,?,?,?,?)');
      /* act_prev is only replaced when the file HAS a previous-month column. A
       * file carrying just this month's status used to blank it for every
       * agent, wiping the "was active" reading the month roll had put there -
       * and with it every slept/lost count. */
      $updAct = db()->prepare('UPDATE agents SET act_current = ?, act_prev = IF(? = "", act_prev, ?), act_month = ? WHERE id = ?');
      /* only the base file writes this - see PASS 2 */
      $setBase = db()->prepare('UPDATE agents SET act_base = ?, act_base_month = ? WHERE id = ?');
      $updApk = db()->prepare('UPDATE agents SET apk_version = ?, apk_month = ? WHERE id = ?');
      $updWdBase = db()->prepare('UPDATE agents SET wd_target_base = ?, wd_target_month = ? WHERE id = ?');
      $flagged = 0; $newAgents = 0;
      /* Flags are recomputed once, after every row is written, by comparing the
       * BDO's live claims with the month's ENTIRE office record - see the
       * reconciliation block below. */
      /* A fresh performance file is the new truth: wipe this month's flags so
       * old accusations from a superseded file never linger. A priority seed
       * touches nothing.
       *
       * BUT the BDO's ANSWERS are his work, not the file's: remember them first
       * and re-attach them below when the same accusation is raised again.
       * Without this he had to re-type the same explanation after every weekly
       * upload, and the OM saw a wall of "no answer yet" that the BDO had in
       * fact already answered. */
      $cleared = 0;
      $keptAnswers = array();
      /* Agents a BDO woke by hand this month - their status must survive a file
       * that still shows them dormant (see the $updAct call in PASS 2). */
      $bdoWoke = array();
      if (!$priorityMode) {
        $wq0 = db()->prepare("SELECT agent_id FROM agent_month_kpi
                              WHERE month = ? AND kpi = 'active' AND source = 'bdo'");
        $wq0->execute(array($month));
        foreach ($wq0->fetchAll() as $r0) $bdoWoke[(int)$r0['agent_id']] = true;
      }
      if (!$priorityMode) {
        $aq = db()->prepare("SELECT agent_id, bdo, kpi, bdo_response, bdo_note, responded_at
                             FROM flags WHERE month = ? AND bdo_response <> ''");
        $aq->execute(array($month));
        foreach ($aq->fetchAll() as $r) {
          $keptAnswers[$r['agent_id'] . '|' . $r['bdo'] . '|' . $r['kpi']] =
            array($r['bdo_response'], $r['bdo_note'], $r['responded_at']);
        }
        $del = db()->prepare('DELETE FROM flags WHERE month = ?');
        $del->execute(array($month));
        $cleared = $del->rowCount();
      }

      /* PASS 1: parse everything (needed for office snapshot totals). */
      $apkRequired = setting_get('apk_required_version', '2.0');
      $parsed = array();
      $zero = array('serving' => 0, 'float' => 0, 'visits' => 0, 'apk' => 0, 'waked' => 0, 'lost' => 0, 'withdraw' => 0, 'accel' => 0,
                    /* the month's own KPIs, whatever the OM set up */
                    'custom' => array());
      $stats = $zero;
      $byStation = array(); /* SA-station breakdown, per region */
      /* A blank SA STATION cell is a missing value, not a separate region: the
       * row belongs to the home station and must not vanish from that station's
       * attainment. We still COUNT the blanks and hand the number back so the OM
       * can get the file fixed at source. */
      $homeStation = strtoupper(setting_get('home_station', 'ARUSHA'));
      $blankStation = 0;
      /* stations no longer worked (MANYARA) are not read at all - not into
       * the office totals, not into anybody's round, not into any score */
      $exStations = perf_excluded_stations($month);
      $skippedStation = 0;

      /*
       * THE MONTH'S BASELINE, from the base file.
       *
       * Waking used to be decided by the performance file's own 'previous
       * activeness' column, which meant the file being judged also supplied
       * the standard it was judged against - and every weekly file re-stated
       * it. A man woken in week 1 could stop counting as having woken anybody
       * because week 3's file happened to carry that agent as previously
       * active. The base file is the month's standing photograph, taken
       * before the work started, and it is the only fair thing to measure the
       * month against.
       *
       * Keyed by account number because agent ids are not resolved until
       * PASS 2, and waking has to be decided here in PASS 1 where the office
       * totals are counted.
       */
      $actBase = array();
      $abq = db()->prepare('SELECT acc, act_base FROM agents WHERE act_base_month = ? AND act_base <> ""');
      $abq->execute(array($month));
      foreach ($abq->fetchAll() as $ab) $actBase[(string)$ab['acc']] = $ab['act_base'];
      $baselineFrom = count($actBase);
      $filePrev = false;   /* does the file carry last month's activeness column? */
      foreach ($rows as $raw) {
        $r = parse_weekly_row($raw, $month);
        if (!$r) continue;
        if ($r['station'] === '') { $blankStation++; $r['station'] = $homeStation; }
        if (in_array($r['station'], $exStations, true)) { $skippedStation++; continue; }
        $r['act_cur'] = act_norm($r['activeness']);
        $r['act_prev'] = act_norm($r['activeness_prev']);
        $r['apk_yes'] = apk_is_yes($r['apk_raw'], $apkRequired);
        /* APK credit = truly UPGRADED: below the required version (or unknown)
         * last month, at/above it now - mirrors how waked works for activeness */
        $r['apk_up'] = $r['apk_yes'] && !apk_is_yes($r['apk_prev_raw'], $apkRequired);
        /*
         * WAKED, LOST, OR UNCHANGED - against the BASE FILE.
         *
         *   base INACTIVE -> now ACTIVE    = woken, +1
         *   base ACTIVE   -> now INACTIVE  = lost,  -1 (net_active carries it)
         *   anything else                 = unchanged, and worth nothing
         *
         * The file's own 'previous activeness' column is the fallback, and only
         * the fallback: a month whose base file has not been uploaded yet must
         * keep working the way it always did rather than quietly score every
         * officer at zero for a file the OM has not sent in.
         */
        $r['act_base'] = isset($actBase[(string)$r['acc']]) ? $actBase[(string)$r['acc']] : $r['act_prev'];
        $r['waked'] = ($r['act_cur'] === 'ACTIVE' && $r['act_base'] === 'INACTIVE');
        $r['lost'] = ($r['act_cur'] === 'INACTIVE' && $r['act_base'] === 'ACTIVE');
        if ($r['act_prev'] !== '') $filePrev = true;
        $parsed[] = $r;
        $stKey = $r['station'];
        if (!isset($byStation[$stKey])) $byStation[$stKey] = $zero;
        if ($r['served'] === 'SERVED') {
          $stats['serving']++; $stats['float'] += $r['float'];
          $byStation[$stKey]['serving']++; $byStation[$stKey]['float'] += $r['float'];
        }
        if ($r['visit'] === 'YES') { $stats['visits']++; $byStation[$stKey]['visits']++; }
        if ($r['apk_up']) { $stats['apk']++; $byStation[$stKey]['apk']++; }
        $stats['withdraw'] += $r['withdraw'];
        $byStation[$stKey]['withdraw'] += $r['withdraw'];
        /* one agent, one point, and only once he is all the way there */
        if ($r['wd_target'] > 0 && $r['wd_txn'] >= $r['wd_target']) {
          $stats['accel']++;
          $byStation[$stKey]['accel']++;
        }
        /* whatever else this month is measuring - summed for a number KPI,
         * counted for a flag/word/version one, exactly as the OM set it up */
        if (!empty($r['custom'])) {
          foreach ($r['custom'] as $ck => $cv) {
            if (!isset($stats['custom'][$ck])) $stats['custom'][$ck] = 0;
            if (!isset($byStation[$stKey]['custom'][$ck])) $byStation[$stKey]['custom'][$ck] = 0;
            $stats['custom'][$ck] += $cv;
            $byStation[$stKey]['custom'][$ck] += $cv;
          }
        }
      }
      /*
       * WOKEN AND LOST THE BANK'S WAY (v1.95), whenever the performance file
       * carries last month's column beside this month's: woken = not active
       * then, active now; lost = active then, not active now (blank counts as
       * not active). The net is then "active now minus active then" - the
       * bank's own figure - on the office dashboard, in every officer's
       * activeness credit and on the report card alike. The base-file reading
       * above stays for a file without last month's column.
       *
       * Also noted here: which KPIs this file carries at all. One that is never
       * YES anywhere in it is a column the file does not track, and a file
       * that does not track something cannot clear anybody's tick for it.
       */
      $actByFile = $scoring && $filePrev;
      $carries = array('served' => false, 'visit' => false, 'apk' => false, 'active' => false);
      foreach ($parsed as &$pr) {
        if ($actByFile) {
          $pr['waked'] = ($pr['act_prev'] !== 'ACTIVE' && $pr['act_cur'] === 'ACTIVE');
          $pr['lost'] = ($pr['act_prev'] === 'ACTIVE' && $pr['act_cur'] !== 'ACTIVE');
        }
        $stKey = $pr['station'];
        if ($pr['waked']) { $stats['waked']++; $byStation[$stKey]['waked']++; }
        if ($pr['lost']) { $stats['lost']++; $byStation[$stKey]['lost']++; }
        if ($pr['served'] === 'SERVED') $carries['served'] = true;
        if ($pr['visit'] === 'YES') $carries['visit'] = true;
        if ($pr['apk_yes']) $carries['apk'] = true;
        if ($pr['act_cur'] !== '') $carries['active'] = true;
      }
      unset($pr);
      if (!count($parsed) && $skippedStation) fail('No rows in this file are for the stations the office works - nothing was imported.');
      if (!count($parsed)) fail('No valid agent rows found (need at least an Agent Account column)');
      $stats['net_active'] = $stats['waked'] - $stats['lost'];
      foreach ($byStation as $k => $s) $byStation[$k]['net_active'] = $s['waked'] - $s['lost'];
      $stats['_stations'] = $byStation; /* rides inside the snapshot json */

      /* Does this base file carry the month's activeness at all? Only then is
       * it the authority on it - a base file without the column must not wipe
       * every agent's status. */
      $actAuthority = false;
      if ($mode === 'fixed') {
        foreach ($parsed as $p0) { if ($p0['act_cur'] !== '') { $actAuthority = true; break; } }
      }
      $actInFile = array(); $actUnread = array(); $actCleared = 0;

      /* Register this upload: dated, labelled, and every row/credit it writes
       * carries its id - so it can be renamed or ERASED as one unit later. */
      /* THE FINAL FILE: only a performance file can be it */
      $isFinal = $mode === 'performance' && (string)bval('final') !== '' && (string)bval('final') !== '0';
      $upLabel = trim((string)bval('label'));
      if ($upLabel === '') {
        $upLabel = ($mode === 'fixed' ? 'Monthly database baseline - '
                    : ($isFinal ? 'Final performance - ' : ($week !== '' ? $week . ' - ' : '')))
                 . $month . ' file';
      }
      db()->prepare('INSERT INTO uploads (month, week, label, by_user, rows_count, stats, kind) VALUES (?,?,?,?,?,?,?)')
          ->execute(array($month, $week, mb_substr($upLabel, 0, 160), $u['username'], count($parsed), json_encode($stats), $mode));
      $uploadId = (int)db()->lastInsertId();
      if ($isFinal) {
        try { db()->prepare('UPDATE uploads SET final = 1 WHERE id = ?')->execute(array($uploadId)); }
        catch (Exception $e) { /* v32 not applied yet - the date rule still applies */ }
      }
      /* DOES THIS FILE DECIDE THE MONTH? A performance file does - unless an
       * earlier one was ticked as the final file and this one is not. */
      $decides = false;
      if ($scoring) {
        $decides = $isFinal;
        if (!$decides) {
          try {
            $fq0 = db()->prepare("SELECT 1 FROM uploads WHERE month = ? AND kind = 'performance' AND final = 1 AND id <> ? LIMIT 1");
            $fq0->execute(array($month, $uploadId));
            $decides = !$fq0->fetch();
          } catch (Exception $e) { $decides = true; /* v32 not applied - nothing is final */ }
        }
      }
      /* what the file says about each agent, filled in PASS 2 */
      $fileSays = array(); $fileAct = array();

      /* PASS 2: write agents, history, bases, ledger, flags. */
      foreach ($parsed as $r) {
        // resolve BDO: row column -> global choice -> unassigned; auto-create unknown
        $key = 'unassigned';
        $label = $r['bdo'] !== '' ? $r['bdo'] : $globalBdo;
        if ($label !== '') {
          $lk = strtolower($label);
          if (isset($userByName[$lk])) $key = $userByName[$lk];
          else {
            $slug = substr(preg_replace('/[^a-z0-9]/', '', $lk), 0, 40);
            if ($slug !== '') {
              if (!isset($userByKey[$slug])) {
                $insUser->execute(array($slug, $label, password_hash(bin2hex(random_bytes(24)), PASSWORD_BCRYPT)));
                $userByKey[$slug] = array('username' => $slug);
                $created[] = $slug;
              }
              $key = $slug;
            }
          }
        }
        /* Positive results with no BDO named = the partner did it -> "partners". */
        $positive = ($r['served'] === 'SERVED' || $r['visit'] === 'YES' || $r['apk_yes'] || $r['waked']);
        if ($key === 'unassigned' && $positive) $key = 'partners';
        /*
         * THE BRANCH DECIDES WHO IS CREDITED.
         *
         * The file's Assigned BDO column is a note somebody typed; the branch
         * assignment is what the office actually decided. Where a branch has
         * an owner he takes the row - serving, visits, APK, activeness, float
         * and acceleration alike - whatever name the column carries.
         *
         * A branch nobody is assigned to falls through to the old behaviour,
         * so the office can move one branch at a time.
         */
        $bOwn = branch_owner($r['branch']);
        if ($bOwn !== '') $key = $bOwn;
        $bdos[$key] = true;
        /* A REAL OFFICER NAMED BESIDE THIS AGENT - not the 'unassigned' or
         * 'partners' placeholders, which are nobody's round. */
        $named = ($key !== 'unassigned' && $key !== 'partners');

        $findAgent->execute(array($r['acc']));
        $found = $findAgent->fetch();
        if ($found) {
          $id = (int)$found['id'];
          $updAgent->execute(array($r['location'],$r['location'],$r['location'],$r['location'],$r['name'],$r['name'],$r['phone'],$r['phone'],$r['branch'],$r['branch'],$r['location'],$r['location'],$r['partner'],$r['station'],$r['station'],$id));
        } else {
          $insAgent->execute(array($r['acc'],$r['name'],$r['phone'],$r['branch'],$r['location'],$r['partner'],$r['station']));
          $id = (int)db()->lastInsertId();
          $newAgents++;   /* never seen before - a BDO can claim him */
        }
        /* Activeness transition snapshot - drives the Inactive Agents panel.
         *
         * An agent the BDO already WOKE this month must not be pushed back onto
         * the "Inactive - wake up" list by a file that was cut before the wake:
         * to him it looks like his work was thrown away, and the agent reads as
         * though nothing was ever done. His wake credit stands, so the agent
         * stays ACTIVE here. The OFFICE numbers are untouched (they are still
         * exactly what the file said), and if the file really does disagree the
         * reconciliation below raises the flag for the OM to judge. */
        $actCur = $r['act_cur'];
        /* ...except in a file that decides the month: there the file's status
         * stands, and a wake it does not show is cleared below (v1.95) */
        if (!$decides && $actCur === 'INACTIVE' && isset($bdoWoke[$id])) $actCur = 'ACTIVE';
        /* THE BASE FILE IS THIS MONTH'S STATUS. It is written as the file has
         * it - blank included - so the status carried over from last month
         * never survives a base file that says something else. */
        if ($actAuthority) {
          $updAct->execute(array($actCur, $r['act_prev'], $r['act_prev'], $month, $id));
          $actInFile[$id] = $actCur;
          if ($actCur === '' && trim((string)$r['activeness']) !== '' && count($actUnread) < 5) {
            $actUnread[trim((string)$r['activeness'])] = true;
          }
        } elseif ($actCur !== '' || $r['act_prev'] !== '') {
          $updAct->execute(array($actCur, $r['act_prev'], $r['act_prev'], $month, $id));
        }
        /*
         * THE BASE FILE SETS THE BASELINE, and only the base file.
         *
         * It is the photograph the month is measured against, so it is written
         * from the FILE'S OWN reading and never from $actCur - $actCur carries
         * the BDO's wake forward so the agent does not reappear on the wake-up
         * list, and letting that leak into the baseline would quietly erase the
         * very wake it is meant to record.
         *
         * A performance file never touches it. If it did, the standard would
         * move every time the work was measured, which is the fault this
         * replaces.
         */
        if ($mode === 'fixed' && $r['act_cur'] !== '') {
          $setBase->execute(array($r['act_cur'], $month, $id));
        }
        /* The baseline file also carries each agent's APK version. Store it so
         * the list can say "on 1.8" instead of only pass/fail against the
         * required version. */
        if ($mode === 'fixed' && trim((string)$r['apk_raw']) !== '') {
          $updApk->execute(array(trim((string)$r['apk_raw']), $month, $id));
        }
        /* ...and his Withdraw Target. This file writes no service history, so
         * without this the target is gone until the first performance file -
         * and the officer cannot see what each agent is being asked to do. */
        if ($mode === 'fixed' && $r['wd_target'] > 0) {
          try { $updWdBase->execute(array($r['wd_target'], $month, $id)); } catch (Exception $e) { /* v31 not applied yet */ }
        }

        $agents++;
        /* PRIORITY MODE is a DATABASE SEED, not performance: it only creates or
         * updates the agent record and drops him into a BDO's priority base. It
         * writes NO service history, NO ledger credits, NO flags and never
         * touches the office snapshot - those agents are last months' known
         * base, not this month's claims. */
        if ($priorityMode) {
          /*
           * THE BASE FILE HANDS OUT THE PORTFOLIO.
           *
           * It used to hand out nothing - 'who holds an agent is decided by who
           * serves him, not by whose name a spreadsheet put beside him'. That
           * kept officers from opening a month holding agents they had never
           * visited, and it was paid for with every officer's round shrinking
           * to whatever he had happened to serve: the file named hundreds of
           * agents beside him, and the app counted a handful. The office
           * assigns portfolios, the file says what they are, and an officer
           * measured on a round he does not recognise stops trusting the
           * number.
           *
           * So the name beside the agent puts him in that officer's base.
           * base_assign() keeps the two guards that still matter: an agent
           * with no physical location is in nobody's round until somebody
           * captures where he is, and an agent another officer has SERVED
           * this month stays with the man who served him - a spreadsheet does
           * not take a door away from the officer who walked through it.
           */
          if ($named) base_assign($month, $key, $id, $kind);
          continue;
        }

        if ($r['served'] === 'SERVED') $served++;
        $insSvc->execute(array($id, $key, $month, $week, date('Y-m-d'), date('H:i'),
                               $r['visit'], $r['apk_yes'] ? 'YES' : 'NO', $r['float'], $r['activeness'], $r['sa'], $r['served'],
                               $r['wd_target'], $r['wd_txn'], $r['campaign'], $uploadId,
                               /* both activeness columns, as the file has them (v34) */
                               $r['act_prev'], $r['act_cur']));
        /* In his round if the file NAMES him beside the agent - the portfolio
         * the office assigned - or if the file shows the agent SERVED. The
         * old rule was served-only, which is why rounds read as a fraction of
         * what the file said each officer held. base_assign() still refuses an
         * agent with no location, and still leaves an agent with the officer
         * who served him live this month. */
        if ($r['served'] === 'SERVED' || $named) base_assign($month, $key, $id, $kind);
        /* Ledger credits (BDO personal scores; first credit wins). */
        if ($r['served'] === 'SERVED') $insKpi->execute(array($month, $id, 'served', $key, $uploadId));
        if ($r['visit'] === 'YES') $insKpi->execute(array($month, $id, 'visit', $key, $uploadId));
        if ($r['apk_up']) $insKpi->execute(array($month, $id, 'apk', $key, $uploadId));
        if ($r['waked']) $insKpi->execute(array($month, $id, 'active', $key, $uploadId));
        if ($decides) {
          if (!isset($fileSays[$id])) $fileSays[$id] = array('served' => false, 'visit' => false, 'apk' => false, 'active' => false);
          if ($r['served'] === 'SERVED') $fileSays[$id]['served'] = true;
          if ($r['visit'] === 'YES') $fileSays[$id]['visit'] = true;
          if ($r['apk_up']) $fileSays[$id]['apk'] = true;
          if ($r['waked']) $fileSays[$id]['active'] = true;
          $fileAct[$id] = $r['act_cur'];
        }

      }

      /*
       * ================= THE FILE DECIDES (v1.95) =================
       *
       * The month's current performance file is what the office holds, and
       * every number an officer is measured on has to add up to it: served,
       * visits, APK, woken. A tick the file did not show kept counting - under
       * a flag, or until somebody dealt with it - so his branch page and his
       * score read more than the Excel did.
       *
       * Now every tick the file does not show is taken off: a BDO's own, the
       * partner's, or a credit an earlier file of the month gave. It is moved
       * to kpi_cleared, not lost - erasing this upload puts each one back.
       *
       * Left alone:
       *   - a KPI the file does not carry at all ($carries);
       *   - a mark the OM awarded himself;
       *   - a field recruit, whom the bank's file cannot list yet;
       *   - agents of a station no longer worked;
       *   - everything, when a final file is already in and this one is not.
       * Work ticked after this upload stands until the next file judges it.
       */
      $kpiCleared = array('served' => 0, 'visit' => 0, 'apk' => 0, 'active' => 0);
      if ($decides) {
        $judged = array();
        foreach ($carries as $kk => $on) { if ($on) $judged[] = $kk; }
        if (count($judged)) {
          $inK = implode(',', array_fill(0, count($judged), '?'));
          $lq = db()->prepare("SELECT k.id, k.agent_id, k.kpi,
                                      EXISTS (SELECT 1 FROM base b WHERE b.month = k.month AND b.agent_id = k.agent_id
                                                AND b.kind = 'new') AS recruit
                               FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                               WHERE k.month = ? AND k.kpi IN ($inK) AND k.awarded_by = ''" . perf_station_sql('a', $month));
          $lq->execute(array_merge(array($month), $judged));
          $clearIds = array(); $unwake = array(); $count = $kpiCleared;
          foreach ($lq->fetchAll() as $k0) {
            $aid = (int)$k0['agent_id'];
            if (isset($fileSays[$aid])) {
              if ($fileSays[$aid][$k0['kpi']]) continue;
            } elseif ((int)$k0['recruit']) {
              continue;
            }
            $clearIds[] = (int)$k0['id'];
            $count[$k0['kpi']]++;
            /* a wake set him ACTIVE on the spot - with the wake gone, he is
             * what the file says, or what he was before it */
            if ($k0['kpi'] === 'active') $unwake[] = $aid;
          }
          if (count($clearIds)) {
            /* all of it or none of it: a tick is never deleted without its copy */
            $pdo = db();
            try {
              $pdo->beginTransaction();
              foreach (array_chunk($clearIds, 500) as $chunk) {
                $inC = implode(',', array_fill(0, count($chunk), '?'));
                $pdo->prepare("INSERT INTO kpi_cleared (cleared_by, month, agent_id, kpi, bdo, source, proof, proof_note,
                                                        awarded_by, upload_id, at)
                               SELECT ?, month, agent_id, kpi, bdo, source, proof, proof_note, awarded_by, upload_id, at
                               FROM agent_month_kpi WHERE id IN ($inC)")
                    ->execute(array_merge(array($uploadId), $chunk));
                $pdo->prepare("DELETE FROM agent_month_kpi WHERE id IN ($inC)")->execute($chunk);
              }
              $setAct = $pdo->prepare('UPDATE agents SET act_current = ?, act_month = ? WHERE id = ?');
              foreach ($unwake as $aid) {
                $setAct->execute(array(isset($fileAct[$aid]) ? $fileAct[$aid] : act_status_before_wake($aid, $month), $month, $aid));
              }
              $pdo->commit();
              $kpiCleared = $count;
            } catch (Exception $e) {
              if ($pdo->inTransaction()) $pdo->rollBack();
              error_log('IMANI clear: ' . $e->getMessage());
            }
          }
        }
      }

      /* THE RACE: every acceleration tick of the month against this file (v1.97) */
      $accelChecked = $decides ? accel_claims_verify($month, $uploadId) : null;

      /* ================= MONTH-WIDE RECONCILIATION =================
       * Judge every live BDO claim against EVERYTHING the office has reported
       * this month (day 1 onwards), not against the single file being imported.
       * Weekly files each cover only part of the base, so a week-4 file must
       * never overturn what week 1 already confirmed. A KPI counts as backed if
       * ANY upload this month confirms it - including activeness: an agent the
       * BDO genuinely woke in week 1 may have gone dormant again by week 4, and
       * that later relapse is not a false claim. */
      if (!$priorityMode) {
        $rq2 = db()->prepare("SELECT k.agent_id, k.bdo, k.kpi, a.acc,
                                     EXISTS(SELECT 1 FROM service_history s
                                            WHERE s.agent_id = k.agent_id AND s.month = k.month
                                              AND s.source <> 'bdo'
                                              AND LOWER(s.activeness) LIKE 'activ%') AS f_active,
                                     EXISTS(SELECT 1 FROM service_history s
                                            WHERE s.agent_id = k.agent_id AND s.month = k.month
                                              AND s.source <> 'bdo') AS in_file,
                                     /*
                                      * SERVED IS SERVED, whoever the file put it down to.
                                      *
                                      * This used to require the file to credit a NAMED
                                      * OFFICER, so a row the file attributed to the partner
                                      * left the claim unbacked and raised a flag. But a flag
                                      * is an accusation that the work was not done, and the
                                      * file is agreeing here that it WAS: the agent was
                                      * served. Who gets the credit for serving him is a
                                      * separate question, and it is already settled
                                      * elsewhere - the BDO cannot take a partner-served
                                      * agent at all without his OM awarding him (v1.56.0).
                                      * Having been refused the credit, he was then accused
                                      * of lying about a visit that really happened.
                                      *
                                      * The same reading applies to visits and to waking an
                                      * agent: if the file says it happened, it happened.
                                      */
                                     EXISTS(SELECT 1 FROM service_history s
                                            WHERE s.agent_id = k.agent_id AND s.month = k.month
                                              AND s.source <> 'bdo' AND s.served_status = 'SERVED') AS f_served,
                                     k.awarded_by AS awarded_by,
                                     EXISTS(SELECT 1 FROM service_history s
                                            WHERE s.agent_id = k.agent_id AND s.month = k.month
                                              AND s.source <> 'bdo' AND s.odk = 'YES') AS f_visit,
                                     EXISTS(SELECT 1 FROM service_history s
                                            WHERE s.agent_id = k.agent_id AND s.month = k.month
                                              AND s.source <> 'bdo' AND s.apk = 'YES') AS f_apk
                              FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                              WHERE k.month = ? AND k.source = 'bdo'
                                AND k.bdo NOT IN ('partners','unassigned')");
        $rq2->execute(array($month));

        /*
         * DOES THE FILE EVEN CARRY THIS KPI?
         *
         * yesno() has two outcomes, not three: a column that is missing and a
         * cell left blank both come back 'NO', exactly like a real refusal.
         * The reconciliation then read that manufactured 'NO' as the file
         * CONTRADICTING the officer, and raised a flag against him for it.
         *
         * So a file with no agent-visit column at all accused every BDO of
         * inventing every visit he had marked - hundreds of flags a month,
         * none of them evidence of anything except a column nobody filled in.
         * The APK and activeness columns were present, so those flagged
         * normally; visits, which were not, flagged almost every claim. That
         * lopsided shape is the fingerprint of this bug, not of dishonesty.
         *
         * SILENCE IS NOT DENIAL. A KPI the month's file never affirms even
         * once is a KPI the file is not tracking, and a file that does not
         * track something cannot be used to call a man a liar about it. The
         * moment a file carries one real YES, judgement resumes by itself.
         *
         * The agent-missing-entirely flag below is NOT gated on this: that
         * one is about the agent being absent from the file altogether, which
         * is a fact about the file's rows and not about any column in it.
         */
        $cq = db()->prepare("SELECT
               MAX(s.served_status = 'SERVED')                AS served,
               MAX(s.odk = 'YES')                             AS visit,
               MAX(s.apk = 'YES')                             AS apk,
               MAX(LOWER(s.activeness) LIKE 'activ%')         AS active
             FROM service_history s WHERE s.month = ? AND s.source <> 'bdo'");
        $cq->execute(array($month));
        $carried = $cq->fetch();
        if (!$carried) $carried = array('served' => 0, 'visit' => 0, 'apk' => 0, 'active' => 0);

        /* A KPI the OM switched OFF this month did not exist that month, so it
         * cannot be flagged either - the same rule the chips and the score
         * already follow. */
        $liveMarks = kpi_marks_active($month);

        $saidWhat = array(
          'served' => 'no file this month shows him SERVED',
          'visit'  => 'no file this month shows an agent visit',
          'apk'    => 'no file this month shows APK at ' . $apkRequired . ' or above',
          'active' => 'no file this month ever shows the agent ACTIVE',
        );
        /* Re-attach the answer the BDO already gave for this exact accusation. */
        $reAnswer = db()->prepare('UPDATE flags SET bdo_response = ?, bdo_note = ?, responded_at = ?
                                   WHERE month = ? AND agent_id = ? AND bdo = ? AND kpi = ?');
        $restored = 0;
        $keepAnswer = function ($aid, $who, $kk) use (&$keptAnswers, $reAnswer, $month, &$restored) {
          $key = $aid . '|' . $who . '|' . $kk;
          if (!isset($keptAnswers[$key])) return;
          $a = $keptAnswers[$key];
          $reAnswer->execute(array($a[0], $a[1], $a[2], $month, $aid, $who, $kk));
          $restored++;
        };
        foreach ($rq2->fetchAll() as $c) {
          $aid = (int)$c['agent_id']; $kk = $c['kpi']; $who = $c['bdo'];
          /* The OM awarded this one himself. Re-accusing the officer at every
           * upload would make the OM clear the same flag all month. */
          if ((string)$c['awarded_by'] !== '') continue;
          if (!(int)$c['in_file']) {
            $insFlag->execute(array($month, $aid, $who, $kk,
              'Marked ' . strtoupper($kk) . ' by ' . $who .
              ' but the agent is in NO performance file this month (' . $c['acc'] . ')'));
            $keepAnswer($aid, $who, $kk);
            $flagged++;
            continue;
          }
          $backed = $kk === 'served' ? (int)$c['f_served']
                  : ($kk === 'visit' ? (int)$c['f_visit']
                  : ($kk === 'apk'   ? (int)$c['f_apk'] : (int)$c['f_active']));
          if ($backed) continue;
          /* the file never affirms this KPI anywhere this month - it is not
           * tracking it, so it cannot contradict him about it */
          if (empty($carried[$kk])) continue;
          /* switched off this month = it did not exist this month */
          if ($liveMarks && count($liveMarks) && !in_array($kk, $liveMarks, true)) continue;
          /* No partner-specific accusation any more: a partner-served agent now
           * BACKS the claim above and never reaches this line. What is left here
           * is the only thing a flag was ever meant to say - the file does not
           * show this happening at all. */
          $detail = 'Marked ' . strtoupper($kk) . ' by ' . $who . ' but ' . $saidWhat[$kk] . ' (' . $c['acc'] . ')';
          $insFlag->execute(array($month, $aid, $who, $kk, $detail));
          $keepAnswer($aid, $who, $kk);
          $flagged++;
        }
      }

      /* OFFICE snapshot for the dashboard: main KPIs come from this file, not
       * from BDO manual marks. Re-uploading replaces the month's snapshot.
       * A priority seed never writes it. */
      if (!$priorityMode) setting_set('month_stats_' . $month, json_encode($stats));

      /*
       * NO CARRIED STATUS SURVIVES THE BASE FILE.
       *
       * When the month rolls, each agent keeps last month's status so the
       * officers have something to work from until the base file lands. Once
       * it has landed, an agent the file does not list keeps nothing: his
       * status was last month's, and counting it made the app's active and
       * inactive totals disagree with the file.
       *
       * Left alone: agents created this month (a field recruit is not in a
       * file cut before he joined), agents a BDO woke this month, and agents a
       * performance file has already read this month - those are newer than
       * the base file, not older.
       */
      $actSummary = null;
      if ($actAuthority) {
        $first = $month . '-01';
        $cq = db()->prepare("SELECT a.id FROM agents a
                             WHERE a.act_current <> ''
                               AND a.created_at < ?
                               AND NOT EXISTS (SELECT 1 FROM agent_month_kpi k
                                               WHERE k.month = ? AND k.agent_id = a.id AND k.kpi = 'active')
                               AND NOT EXISTS (SELECT 1 FROM service_history s
                                               WHERE s.month = ? AND s.agent_id = a.id AND s.source <> 'bdo')");
        $cq->execute(array($first, $month, $month));
        $stale = array();
        foreach ($cq->fetchAll() as $c0) { if (!isset($actInFile[(int)$c0['id']])) $stale[] = (int)$c0['id']; }
        foreach (array_chunk($stale, 500) as $chunk) {
          $in0 = implode(',', array_fill(0, count($chunk), '?'));
          $clr = db()->prepare("UPDATE agents SET act_current = '', act_month = ? WHERE id IN ($in0)");
          $clr->execute(array_merge(array($month), $chunk));
          $actCleared += $clr->rowCount();
        }
        /* what the file said, per agent - and what the app now holds, so the
         * OM can lay the two numbers side by side straight away */
        $fa = array('ACTIVE' => 0, 'INACTIVE' => 0, 'blank' => 0);
        foreach ($actInFile as $v0) { if ($v0 === '') $fa['blank']++; else $fa[$v0]++; }
        $sa0 = db()->query("SELECT SUM(act_current = 'ACTIVE') a, SUM(act_current = 'INACTIVE') i FROM agents")->fetch();
        $actSummary = array('file' => $fa, 'fileRows' => count($parsed), 'fileAgents' => count($actInFile),
                            'cleared' => $actCleared, 'unread' => array_keys($actUnread),
                            'appActive' => (int)$sa0['a'], 'appInactive' => (int)$sa0['i']);
      }

      /* new agents arrived, so the branches must own them before anything
       * counts a round size */
      $branchSync = sync_branch_base($month);
      /* THE BASE FILE SETS THE MONTH'S TARGETS: each officer's branch list as
       * it stands now, read once and held for the month */
      $targetsFixed = null;
      if ($mode === 'fixed') {
        $tf = fix_bdo_targets_from_base($month);
        if ($tf !== null) {
          $targetsFixed = array();
          foreach ($tf as $tb => $tp) {
            $targetsFixed[] = array('bdo' => $tb, 'name' => isset($userByKey[$tb]['name']) ? $userByKey[$tb]['name'] : $tb,
                                    'agents' => $tp['n'], 'inactive' => $tp['inactive'], 'apk' => $tp['apk'], 'accel' => $tp['accel']);
          }
        }
      }
      $restored = isset($restored) ? $restored : 0;
      /* Which standard the wakes were judged against. An OM who uploads
       * performance before the base file should be told his activeness was
       * scored off the file's own column, not left to wonder later. */
      $baselineUsed = $actByFile ? 'file-columns' : ($baselineFrom > 0 ? 'base-file' : 'file-column');
      audit($u['id'], 'weekly_upload', $month . ' rows=' . $agents . ' bdos=' . implode('/', array_keys($bdos)) . ($priorityMode ? ' [priority]' : '') . ' flags=' . $flagged . ' answersKept=' . $restored . ' cleared=' . json_encode($kpiCleared) . ($blankStation ? ' blankStation=' . $blankStation : ''));
      respond(array('ok' => true, 'month' => $month, 'rows' => $agents, 'served' => $served,
                    'bdos' => array_keys($bdos), 'createdBdos' => $created, 'flagged' => $flagged,
                    'mode' => $mode, 'scoring' => $scoring,
                    'priorityMode' => $priorityMode, 'flagsCleared' => $cleared, 'stats' => $stats,
                    'answersKept' => $restored, 'newAgents' => $newAgents,
                    /* which standard the wakes were judged against, so an OM who
                     * uploads performance before the base file is told at once */
                    'baselineUsed' => $baselineUsed, 'baselineAgents' => $baselineFrom,
                    'blankStation' => $blankStation, 'homeStation' => $homeStation,
                    'activeness' => $actSummary,
                    'targetsFixed' => $targetsFixed, 'final' => $isFinal,
                    /* v1.95: what the file took off because it does not show it */
                    'decides' => $decides, 'kpiCleared' => $kpiCleared,
                    'accelChecked' => $accelChecked));
    }

    /* ================= TARGETS (typed by OM) ================= */

    case 'targets_get': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      /* Targets are per (month, SA station); station '' is the office-wide row.
       * The OM picks a station and edits that region's numbers. */
      $rows = db()->query('SELECT * FROM targets ORDER BY month DESC, station LIMIT 60')->fetchAll();
      /* Station names must match what the DASHBOARD scopes by, and that comes
       * from the upload snapshot in UPPER CASE. The agents table holds whatever
       * case was typed ("Arusha"), so normalise and de-duplicate here or the
       * picker offers a station that never matches. */
      $stations = array();
      foreach (db()->query('SELECT DISTINCT station FROM agents WHERE station <> ""')->fetchAll() as $r) {
        $s = strtoupper(trim($r['station']));
        if ($s !== '') $stations[$s] = true;
      }
      foreach ($rows as $r) if ($r['station'] !== '') $stations[strtoupper($r['station'])] = true;
      $home = strtoupper(setting_get('home_station', 'ARUSHA'));
      $stations[$home] = true;                       /* the region we actually work */
      $stations = perf_stations_filter(array_keys($stations), open_month());
      sort($stations);
      respond(array('rows' => $rows, 'stations' => $stations, 'homeStation' => $home));
    }

    case 'targets_save': {
      $u = require_auth(); require_perm($u, 'targets', 'e');
      $month = (string)bval('month');
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Provide month as YYYY-MM');
      $station = strtoupper(trim((string)bval('station')));   /* '' = all stations */
      if (strlen($station) > 32) fail('Station name too long');
      /* weights: either all zero (plain average) or they must total 100 */
      $wsum = 0; $w = array();
      foreach (array_keys(office_kpi_defs()) as $col) { $w[$col] = (int)num(bval($col . '_w')); $wsum += $w[$col]; }
      if ($wsum !== 0 && $wsum !== 100) fail('KPI weights must add up to 100% (currently ' . $wsum . '%) - or leave all at 0 for a plain average');
      /* withdraw_target / withdraw_w are no longer written: the office is set an
       * acceleration target now. The columns stay so that months genuinely
       * scored on volume still read back as they were scored. */
      db()->prepare('INSERT INTO targets (month, station, serving_target, float_target, visits_target, apk_target, activeness_target, accel_target,
                       serving_w, float_w, visits_w, apk_w, activeness_w, accel_w)
                     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                     ON DUPLICATE KEY UPDATE serving_target=VALUES(serving_target), float_target=VALUES(float_target),
                       visits_target=VALUES(visits_target), apk_target=VALUES(apk_target), activeness_target=VALUES(activeness_target),
                       accel_target=VALUES(accel_target), serving_w=VALUES(serving_w), float_w=VALUES(float_w),
                       visits_w=VALUES(visits_w), apk_w=VALUES(apk_w), activeness_w=VALUES(activeness_w), accel_w=VALUES(accel_w)')
          ->execute(array($month, $station, (int)num(bval('serving')), (int)num(bval('float')), (int)num(bval('visits')),
                          (int)num(bval('apk')), (int)num(bval('activeness')), (int)num(bval('accel')),
                          $w['serving'], $w['float'], $w['visits'], $w['apk'], $w['activeness'], $w['accel']));
      audit($u['id'], 'targets_save', $month . ' ' . ($station !== '' ? $station : 'ALL') . ($wsum ? ' weighted' : ''));
      respond(array('ok' => true, 'month' => $month, 'station' => $station));
    }

    /* ================= PER-BDO TARGETS + WEIGHTED PERFORMANCE ================= */

    case 'bdo_targets_get': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $st = db()->prepare('SELECT * FROM bdo_targets WHERE month = ?');
      $st->execute(array($month));
      $rows = $st->fetchAll();
      $bdos = db()->query('SELECT username, name FROM users WHERE role = "bdo" AND active = 1 ORDER BY username')->fetchAll();
      /* Where each man ENDED last month. The base-growth target is measured
       * up from here, so the OM sees the floor before he types the ceiling
       * and does not have to go and count anybody's round himself. */
      $floor = array();
      foreach ($bdos as $b) $floor[$b['username']] = base_start_default($month, $b['username']);
      respond(array('month' => $month, 'targets' => $rows, 'bdos' => $bdos, 'baseFloor' => $floor,
                    /* once the base file has fixed them, the agent-count targets are read-only */
                    'fixed' => perf_rules_on($month) ? targets_fixed_info($month) : null,
                    'autoCols' => auto_target_cols()));
    }

    /*
     * OM sets ONE BDO's monthly targets for every KPI plus the weight % of each.
     * Weights must add up to 100.
     */
    case 'bdo_targets_save': {
      $u = require_auth(); require_perm($u, 'targets', 'e');
      $month = (string)bval('month');
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Provide month as YYYY-MM');
      $bdo = strtolower(trim((string)bval('bdo')));
      $bq = db()->prepare('SELECT 1 FROM users WHERE username = ?');
      $bq->execute(array($bdo));
      if ($bdo === '' || !$bq->fetch()) fail('Choose a BDO');
      $vals = array(); $wsum = 0;
      foreach (array_keys(kpi_defs()) as $col) {
        $vals[$col . '_target'] = (int)num(bval($col));
        $w = (int)num(bval($col . '_w'));
        $vals[$col . '_w'] = $w; $wsum += $w;
      }
      if ($wsum !== 100) fail('KPI weights must add up to 100% (currently ' . $wsum . '%)');
      /* Once the base file has fixed this month's targets they are not typed:
       * whatever the form sent for them, the counts off his branch list stand. */
      $fixed = perf_rules_on($month) ? targets_fixed_info($month) : null;
      $curRow = array();
      if ($fixed) {
        $cq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ? AND bdo = ?');
        $cq->execute(array($month, $bdo));
        $curRow = $cq->fetch() ?: array();
        foreach (auto_target_cols() as $ac) $vals[$ac . '_target'] = isset($curRow[$ac . '_target']) ? (int)$curRow[$ac . '_target'] : 0;
      }
      /* The floor the growth is measured from. Blank means 'where he ended',
       * which is the answer nearly every time; the OM can still overrule it
       * for a man who transferred in mid-month with somebody else's round.
       * Once the base file has fixed the month, 'where he ended' is the size
       * of his branch list at that moment. */
      $bs = trim((string)bval('base_start'));
      $baseStart = $bs !== '' ? (int)num($bs)
        : (($fixed && isset($curRow['base_start'])) ? (int)$curRow['base_start'] : base_start_default($month, $bdo));
      db()->prepare('INSERT INTO bdo_targets (month, bdo, serving_target, float_target, visits_target, apk_target, activeness_target,
                       serving_w, float_w, visits_w, apk_w, activeness_w, base_start, base_target, base_w,
                       accel_target, accel_w)
                     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                     ON DUPLICATE KEY UPDATE serving_target=VALUES(serving_target), float_target=VALUES(float_target),
                       visits_target=VALUES(visits_target), apk_target=VALUES(apk_target), activeness_target=VALUES(activeness_target),
                       serving_w=VALUES(serving_w), float_w=VALUES(float_w), visits_w=VALUES(visits_w),
                       apk_w=VALUES(apk_w), activeness_w=VALUES(activeness_w),
                       base_start=VALUES(base_start), base_target=VALUES(base_target), base_w=VALUES(base_w),
                       accel_target=VALUES(accel_target), accel_w=VALUES(accel_w)')
          ->execute(array($month, $bdo, $vals['serving_target'], $vals['float_target'], $vals['visits_target'],
                          $vals['apk_target'], $vals['activeness_target'], $vals['serving_w'], $vals['float_w'],
                          $vals['visits_w'], $vals['apk_w'], $vals['activeness_w'],
                          $baseStart, $vals['base_target'], $vals['base_w'],
                          $vals['accel_target'], $vals['accel_w']));
      audit($u['id'], 'bdo_targets_save', $month . ' ' . $bdo);
      respond(array('ok' => true));
    }

    /*
     * SET EVERY BDO AT ONCE. Typing the same five numbers for each officer in
     * turn was the slowest job of the month; this writes one set of targets to
     * every active BDO, after which any individual can be adjusted in his own
     * card. `onlyMissing` fills in the ones nobody has been given yet without
     * touching targets already tailored by hand.
     */
    case 'bdo_targets_save_all': {
      $u = require_auth(); require_perm($u, 'targets', 'e');
      $month = (string)bval('month');
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Provide month as YYYY-MM');
      $onlyMissing = (string)bval('onlyMissing') !== '';
      $vals = array(); $wsum = 0;
      foreach (array_keys(kpi_defs()) as $col) {
        $vals[$col . '_target'] = (int)num(bval($col));
        $w = (int)num(bval($col . '_w'));
        $vals[$col . '_w'] = $w; $wsum += $w;
      }
      if ($wsum !== 100) fail('KPI weights must add up to 100% (currently ' . $wsum . '%)');

      $bdos = db()->query('SELECT username FROM users WHERE role = "bdo" AND active = 1')->fetchAll();
      if (!$bdos) fail('There are no active BDO accounts to set');
      $have = array();
      $hq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ?');
      $hq->execute(array($month));
      foreach ($hq->fetchAll() as $r) $have[$r['bdo']] = $r;
      $fixed = perf_rules_on($month) ? targets_fixed_info($month) : null;

      $ins = db()->prepare('INSERT INTO bdo_targets (month, bdo, serving_target, float_target, visits_target, apk_target, activeness_target,
                              serving_w, float_w, visits_w, apk_w, activeness_w, base_start, base_target, base_w,
                              accel_target, accel_w)
                            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                            ON DUPLICATE KEY UPDATE serving_target=VALUES(serving_target), float_target=VALUES(float_target),
                              visits_target=VALUES(visits_target), apk_target=VALUES(apk_target), activeness_target=VALUES(activeness_target),
                              serving_w=VALUES(serving_w), float_w=VALUES(float_w), visits_w=VALUES(visits_w),
                              apk_w=VALUES(apk_w), activeness_w=VALUES(activeness_w),
                              base_start=VALUES(base_start), base_target=VALUES(base_target), base_w=VALUES(base_w),
                              accel_target=VALUES(accel_target), accel_w=VALUES(accel_w)');
      $set = 0; $skipped = 0;
      foreach ($bdos as $b) {
        if ($onlyMissing && isset($have[$b['username']])) { $skipped++; continue; }
        /* One base-growth CEILING for everyone, but the FLOOR is each man's
         * own - they did not all end the month in the same place, and a
         * shared floor would score them on rounds they never had. */
        $v = $vals;
        $floor = base_start_default($month, $b['username']);
        if ($fixed) {
          /* the base file fixed each man's own counts - only the weights,
           * float and the growth ceiling are shared out */
          $cur0 = isset($have[$b['username']]) ? $have[$b['username']] : array();
          foreach (auto_target_cols() as $ac) $v[$ac . '_target'] = isset($cur0[$ac . '_target']) ? (int)$cur0[$ac . '_target'] : 0;
          if (isset($cur0['base_start'])) $floor = (int)$cur0['base_start'];
        }
        $ins->execute(array($month, $b['username'], $v['serving_target'], $v['float_target'], $v['visits_target'],
                            $v['apk_target'], $v['activeness_target'], $v['serving_w'], $v['float_w'],
                            $v['visits_w'], $v['apk_w'], $v['activeness_w'],
                            $floor, $v['base_target'], $v['base_w'],
                            $v['accel_target'], $v['accel_w']));
        $set++;
      }
      audit($u['id'], 'bdo_targets_save_all', $month . ' set=' . $set . ' kept=' . $skipped . ($onlyMissing ? ' [only missing]' : ''));
      respond(array('ok' => true, 'month' => $month, 'set' => $set, 'kept' => $skipped, 'total' => count($bdos)));
    }

    /* Weighted scores for every BDO with targets in the month (OM/MD view). */
    case 'bdo_performance': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      /* every active BDO, whether or not the OM has set his targets yet */
      $tq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ?');
      $tq->execute(array($month));
      $targets = array();
      foreach ($tq->fetchAll() as $t) $targets[$t['bdo']] = $t;
      $bdos = db()->query('SELECT username, name, specialty FROM users WHERE role = "bdo" AND active = 1 ORDER BY username')->fetchAll();
      $out = array();
      foreach ($bdos as $b) {
        if (isset($targets[$b['username']])) {
          /* the activeness specialist is scored on activeness ONLY (waked + recruited) */
          $s = $b['specialty'] === 'activeness'
            ? bdo_score_specialist(bdo_scored_actuals($month, $b['username']), $targets[$b['username']])
            : bdo_score(bdo_scored_actuals($month, $b['username']), $targets[$b['username']]);
          $out[] = array('bdo' => $b['username'], 'name' => $b['name'], 'score' => $s['score'], 'flag' => $s['flag'], 'kpis' => $s['kpis'], 'hasTargets' => true);
        } else {
          $out[] = array('bdo' => $b['username'], 'name' => $b['name'], 'score' => null, 'flag' => 'none', 'kpis' => new stdClass(), 'hasTargets' => false);
        }
      }
      usort($out, function ($a, $b) {
        $as = $a['score'] === null ? -1 : $a['score'];
        $bs = $b['score'] === null ? -1 : $b['score'];
        if ($as !== $bs) return $bs - $as;
        return strcmp($a['name'], $b['name']);
      });
      respond(array('month' => $month, 'rows' => $out));
    }

    /*
     * ONE OFFICER'S WEIGHTED SCORE, MONTH BY MONTH.
     *
     * bdo_performance answers "how is everyone doing THIS month". It could not
     * answer "is this man getting better or worse", which is the question that
     * actually decides who is coached and who is promoted - and the one every
     * appraisal was being argued from memory. Same maths as the live score
     * (bdo_score, so a KPI switched off in a given month is not scored in that
     * month either), read back over every month the office has run.
     *
     * A month with no targets set has no score. It is returned as null rather
     * than 0: nobody scored zero, the OM simply never set a target, and a zero
     * would drag the average down for a month that was never measured.
     */
    /*
     * EVERY OFFICER'S WEIGHTED SCORE, EVERY MONTH, IN ONE GRID.
     *
     * bdo_performance answers 'how is everyone doing THIS month' and
     * bdo_score_history answers 'how has THIS man travelled'. Neither answers
     * the question an OM actually opens the app with - who is drifting - and
     * he was reading it by loading one month, writing the numbers down, and
     * loading the next.
     *
     * Same maths as both of those (bdo_score over scored actuals, so a flagged
     * claim is out and a KPI switched off in a month is not scored in that
     * month), laid out as officers down and months across.
     *
     * A month an officer had no targets in is null, never 0: nobody scored
     * zero, the OM simply never set a target, and a zero would drag his
     * average down for a month that was never measured.
     */
    case 'bdo_month_matrix': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      /* officers x months, each cell several queries - not a cheap screen */
      rate_limit($u['username'], 'month_matrix', 20, 300);
      $n = (int)num(isset($_GET['months']) ? $_GET['months'] : 12);
      if ($n < 1) $n = 12;
      if ($n > 24) $n = 24;
      $months = array_reverse(db()->query('SELECT month, status FROM months ORDER BY month DESC LIMIT ' . $n)->fetchAll());
      $bdos = db()->query('SELECT username, name, specialty FROM users WHERE role = "bdo" AND active = 1 ORDER BY name')->fetchAll();
      $tq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ? AND bdo = ?');
      $rows = array();
      foreach ($bdos as $b) {
        $scores = array(); $acc = 0; $cnt = 0;
        foreach ($months as $m) {
          $tq->execute(array($m['month'], $b['username']));
          $tg = $tq->fetch();
          if (!$tg) { $scores[$m['month']] = null; continue; }
          $sc = $b['specialty'] === 'activeness'
            ? bdo_score_specialist(bdo_scored_actuals($m['month'], $b['username']), $tg)
            : bdo_score(bdo_scored_actuals($m['month'], $b['username']), $tg);
          $scores[$m['month']] = $sc['score'];
          if ($sc['score'] !== null) { $acc += (int)$sc['score']; $cnt++; }
        }
        $rows[] = array('bdo' => $b['username'], 'name' => $b['name'],
                        'specialty' => (string)$b['specialty'],
                        'scores' => $scores, 'months' => $cnt,
                        'avg' => $cnt ? (int)round($acc / $cnt) : null);
      }
      /* the steadiest at the top, and the officer nobody has set targets for
       * at the bottom rather than mixed in among the low scores */
      usort($rows, function ($a, $b) {
        $x = $a['avg'] === null ? -1 : $a['avg'];
        $y = $b['avg'] === null ? -1 : $b['avg'];
        if ($x !== $y) return $y - $x;
        return strcmp($a['name'], $b['name']);
      });
      respond(array('months' => $months, 'rows' => $rows, 'generatedAt' => date('Y-m-d H:i')));
    }

    case 'bdo_score_history': {
      $u = require_auth();
      $bdo = strtolower(trim((string)(isset($_GET['bdo']) ? $_GET['bdo'] : '')));
      /* his own history is his to see; anyone else's needs the targets view */
      if ($bdo === '' || $bdo === $u['username']) $bdo = $u['username'];
      else require_perm($u, 'targets', 'v');

      $uq = db()->prepare('SELECT username, name, specialty FROM users WHERE username = ?');
      $uq->execute(array($bdo));
      $who = $uq->fetch();
      if (!$who) fail('No such officer', 404);

      /*
       * THREE MONTHS FOR THE MAN, EVERYTHING FOR THE OFFICE.
       *
       * An officer is asking 'am I getting better', and that is answered by the
       * months either side of this one - not by two years of history he cannot
       * change and did not ask for. Management is asking a different question,
       * about direction of travel over a career, so it keeps the long view.
       *
       * Enforced on the SERVER, not by what the screen asks for: the limit is
       * part of what he may see, and a limit the caller chooses is not a limit.
       */
      $lim = can($u, 'targets', 'v') ? 24 : 3;
      $months = db()->query('SELECT month, status FROM months ORDER BY month DESC LIMIT ' . (int)$lim)->fetchAll();
      $tq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ? AND bdo = ?');
      $rows = array(); $acc = 0; $scored = 0; $best = null; $worst = null;
      foreach ($months as $m) {
        $mo = $m['month'];
        $tq->execute(array($mo, $bdo));
        $tg = $tq->fetch();
        if (!$tg) {
          $rows[] = array('month' => $mo, 'status' => $m['status'], 'score' => null,
                          'flag' => 'none', 'hasTargets' => false);
          continue;
        }
        $sc = $who['specialty'] === 'activeness'
            ? bdo_score_specialist(bdo_scored_actuals($mo, $bdo), $tg)
            : bdo_score(bdo_scored_actuals($mo, $bdo), $tg);
        $rows[] = array('month' => $mo, 'status' => $m['status'], 'score' => $sc['score'],
                        'flag' => $sc['flag'], 'hasTargets' => true);
        if ($sc['score'] !== null) {
          $acc += (int)$sc['score']; $scored++;
          if ($best === null || (int)$sc['score'] > $best) $best = (int)$sc['score'];
          if ($worst === null || (int)$sc['score'] < $worst) $worst = (int)$sc['score'];
        }
      }
      /* oldest first: the point of the list is the direction of travel */
      $rows = array_reverse($rows);
      respond(array(
        'bdo' => $who['username'], 'name' => $who['name'],
        'specialty' => (string)$who['specialty'], 'monthsShown' => (int)$lim,
        'rows' => $rows,
        'average' => $scored > 0 ? (int)round($acc / $scored) : null,
        'monthsScored' => $scored, 'best' => $best, 'worst' => $worst,
      ));
    }

    /*
     * ===================== THE WEEK =====================
     *
     * Fuel is issued weekly, so it has to be earned weekly, and nothing in the
     * app could say what a man had to do by Friday - every target was
     * month-shaped. A week here is whatever span of dates the OM says it is,
     * because the office does not always run Monday to Sunday and a rule that
     * pretends otherwise gets worked around instead of followed.
     */
    case 'weeks_get': {
      $u = require_auth();
      $rows = db()->query('SELECT * FROM weeks ORDER BY date_from DESC LIMIT 60')->fetchAll();
      respond(array('weeks' => $rows, 'today' => date('Y-m-d')));
    }

    case 'week_save': {
      $u = require_auth(); require_perm($u, 'targets', 'e');
      $from = trim((string)bval('from'));
      $to   = trim((string)bval('to'));
      $d = '/^\d{4}-\d{2}-\d{2}$/';
      if (!preg_match($d, $from) || !preg_match($d, $to)) fail('Give both dates as YYYY-MM-DD');
      if ($to < $from) fail('The week cannot end before it starts');
      /* A span nobody would mean on purpose is nearly always a typo in the
       * year, and it would silently swallow months of work into one week. */
      if ((strtotime($to) - strtotime($from)) > 60 * 86400) fail('That span is over 60 days - check the dates');
      $label = mb_substr(trim((string)bval('label')), 0, 40);
      if ($label === '') $label = $from . ' to ' . $to;
      /* the month a week belongs to is the month it STARTS in - a week that
       * straddles the turn is still the week it began */
      $month = substr($from, 0, 7);
      $id = (int)num(bval('id'));
      if ($id > 0) {
        db()->prepare('UPDATE weeks SET label = ?, month = ?, date_from = ?, date_to = ? WHERE id = ?')
            ->execute(array($label, $month, $from, $to, $id));
      } else {
        $ex = db()->prepare('SELECT id FROM weeks WHERE date_from = ? AND date_to = ?');
        $ex->execute(array($from, $to));
        if ($r = $ex->fetch()) { $id = (int)$r['id']; }
        else {
          db()->prepare('INSERT INTO weeks (label, month, date_from, date_to) VALUES (?,?,?,?)')
              ->execute(array($label, $month, $from, $to));
          $id = (int)db()->lastInsertId();
        }
      }
      audit($u['id'], 'week_save', $label . ' ' . $from . '..' . $to);
      respond(array('ok' => true, 'id' => $id, 'label' => $label, 'month' => $month));
    }

    case 'week_delete': {
      $u = require_auth(); require_perm($u, 'targets', 'e');
      $id = (int)num(bval('id'));
      if ($id <= 0) fail('Which week?');
      db()->prepare('DELETE FROM weekly_targets WHERE week_id = ?')->execute(array($id));
      db()->prepare('DELETE FROM weeks WHERE id = ?')->execute(array($id));
      audit($u['id'], 'week_delete', 'week=' . $id);
      respond(array('ok' => true));
    }

    case 'weekly_targets_get': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      $wid = (int)num(isset($_GET['weekId']) ? $_GET['weekId'] : 0);
      $wq = db()->prepare('SELECT * FROM weeks WHERE id = ?');
      $wq->execute(array($wid));
      $week = $wq->fetch();
      if (!$week) fail('No such week', 404);
      $tq = db()->prepare('SELECT * FROM weekly_targets WHERE week_id = ?');
      $tq->execute(array($wid));
      $bdos = db()->query('SELECT username, name FROM users WHERE role = "bdo" AND active = 1 ORDER BY username')->fetchAll();
      /* his round is the denominator of the serving percentage, so it is shown
       * next to the target - '25% of 280' is a number the OM can weigh */
      $rounds = array();
      foreach ($bdos as $b) $rounds[$b['username']] = week_base_remaining($week['month'], $b['username'], $week['date_from']);
      respond(array('week' => $week, 'targets' => $tq->fetchAll(), 'bdos' => $bdos, 'rounds' => $rounds));
    }

    /* One officer's week. Weights total 100, same rule as the month. */
    case 'weekly_targets_save': {
      $u = require_auth(); require_perm($u, 'targets', 'e');
      $wid = (int)num(bval('weekId'));
      $wq = db()->prepare('SELECT id FROM weeks WHERE id = ?');
      $wq->execute(array($wid));
      if (!$wq->fetch()) fail('No such week', 404);
      $bdo = strtolower(trim((string)bval('bdo')));
      $bq = db()->prepare("SELECT 1 FROM users WHERE username = ? AND role = 'bdo'");
      $bq->execute(array($bdo));
      if ($bdo === '' || !$bq->fetch()) fail('Choose a BDO');
      $keys = array('visits', 'serving', 'activeness', 'unique');
      $v = array(); $wsum = 0;
      foreach ($keys as $k) {
        $v[$k] = (int)num(bval($k));
        $v[$k . '_w'] = (int)num(bval($k . '_w'));
        $wsum += $v[$k . '_w'];
      }
      if ($v['serving'] < 0 || $v['serving'] > 100) fail('Serving is a percentage of his round - give 0 to 100');
      if ($wsum !== 100) fail('Weekly weights must add up to 100% (currently ' . $wsum . '%)');
      db()->prepare('INSERT INTO weekly_targets (week_id, bdo, visits_target, serving_target, activeness_target, visits_w, serving_w, activeness_w, unique_target, unique_w)
                     VALUES (?,?,?,?,?,?,?,?,?,?)
                     ON DUPLICATE KEY UPDATE visits_target=VALUES(visits_target), serving_target=VALUES(serving_target),
                       activeness_target=VALUES(activeness_target), visits_w=VALUES(visits_w),
                       serving_w=VALUES(serving_w), activeness_w=VALUES(activeness_w), unique_target=VALUES(unique_target), unique_w=VALUES(unique_w)')
          ->execute(array($wid, $bdo, $v['visits'], $v['serving'], $v['activeness'],
                          $v['visits_w'], $v['serving_w'], $v['activeness_w'], $v['unique'], $v['unique_w']));
      audit($u['id'], 'weekly_targets_save', 'week=' . $wid . ' ' . $bdo);
      respond(array('ok' => true));
    }

    /* The same week for everybody - the common case, and the one worth one
     * click. Serving is a PERCENTAGE of each man's own round, so one figure is
     * genuinely fair here in a way a flat count of agents would not be. */
    case 'weekly_targets_save_all': {
      $u = require_auth(); require_perm($u, 'targets', 'e');
      $wid = (int)num(bval('weekId'));
      $wq = db()->prepare('SELECT id FROM weeks WHERE id = ?');
      $wq->execute(array($wid));
      if (!$wq->fetch()) fail('No such week', 404);
      $onlyMissing = (string)bval('onlyMissing') !== '';
      $keys = array('visits', 'serving', 'activeness', 'unique');
      $v = array(); $wsum = 0;
      foreach ($keys as $k) {
        $v[$k] = (int)num(bval($k));
        $v[$k . '_w'] = (int)num(bval($k . '_w'));
        $wsum += $v[$k . '_w'];
      }
      if ($v['serving'] < 0 || $v['serving'] > 100) fail('Serving is a percentage of his round - give 0 to 100');
      if ($wsum !== 100) fail('Weekly weights must add up to 100% (currently ' . $wsum . '%)');
      $bdos = db()->query('SELECT username FROM users WHERE role = "bdo" AND active = 1')->fetchAll();
      if (!$bdos) fail('There are no active BDO accounts to set');
      $have = array();
      $hq = db()->prepare('SELECT bdo FROM weekly_targets WHERE week_id = ?');
      $hq->execute(array($wid));
      foreach ($hq->fetchAll() as $r) $have[$r['bdo']] = true;
      $ins = db()->prepare('INSERT INTO weekly_targets (week_id, bdo, visits_target, serving_target, activeness_target, visits_w, serving_w, activeness_w, unique_target, unique_w)
                            VALUES (?,?,?,?,?,?,?,?,?,?)
                            ON DUPLICATE KEY UPDATE visits_target=VALUES(visits_target), serving_target=VALUES(serving_target),
                              activeness_target=VALUES(activeness_target), visits_w=VALUES(visits_w),
                              serving_w=VALUES(serving_w), activeness_w=VALUES(activeness_w), unique_target=VALUES(unique_target), unique_w=VALUES(unique_w)');
      $set = 0; $skipped = 0;
      foreach ($bdos as $b) {
        if ($onlyMissing && isset($have[$b['username']])) { $skipped++; continue; }
        $ins->execute(array($wid, $b['username'], $v['visits'], $v['serving'], $v['activeness'],
                            $v['visits_w'], $v['serving_w'], $v['activeness_w'], $v['unique'], $v['unique_w']));
        $set++;
      }
      audit($u['id'], 'weekly_targets_save_all', 'week=' . $wid . ' set=' . $set . ' kept=' . $skipped);
      respond(array('ok' => true, 'set' => $set, 'kept' => $skipped));
    }

    /*
     * WHAT EACH MAN EARNED THIS WEEK, AND THEREFORE HIS FUEL.
     *
     * A BDO sees his own line and nothing else - fuel is his own business and
     * a league table of it would be read as one. The OM sees everybody.
     */
    /*
     * THE OFFICER'S OWN FUEL, AS OF TODAY.
     *
     * The alarm above his screen reads this. It is the running week - the one
     * whose dates contain today - scored by the same function the OM's table
     * uses, so the officer and the office are never looking at two different
     * numbers for the same man.
     */
    case 'fuel_status': {
      $u = require_auth();
      $today = date('Y-m-d');
      $wq = db()->prepare('SELECT * FROM weeks WHERE date_from <= ? AND date_to >= ? ORDER BY date_from DESC LIMIT 1');
      $wq->execute(array($today, $today));
      $week = $wq->fetch();
      if (!$week) respond(array('week' => null, 'hasTargets' => false, 'today' => $today));
      $tq = db()->prepare('SELECT * FROM weekly_targets WHERE week_id = ? AND bdo = ?');
      $tq->execute(array((int)$week['id'], $u['username']));
      $tg = $tq->fetch();
      if (!$tg) respond(array('week' => $week, 'hasTargets' => false, 'today' => $today));
      $sc = week_score(week_actuals($week['date_from'], $week['date_to'], $u['username']), $tg,
                       week_base_remaining($week['month'], $u['username'], $week['date_from']));
      $daysLeft = max(0, (int)floor((strtotime($week['date_to']) - strtotime($today)) / 86400));
      respond(array('week' => $week, 'hasTargets' => true, 'today' => $today, 'daysLeft' => $daysLeft) + $sc);
    }

    /*
     * EVERYTHING, FOR PAPER.
     *
     * Every month's weighted score for every officer, and every week's fuel
     * award, in one call - computed by the same functions the screens use,
     * because a printed sheet that disagrees with the screen is worse than no
     * sheet. Capped at two years of months and sixty weeks so a long-running
     * office does not time out the shared host on one click.
     */
    case 'fuel_report': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      $bdos = db()->query('SELECT username, name, specialty FROM users WHERE role = "bdo" AND active = 1 ORDER BY name')->fetchAll();

      $weeks = array_reverse(db()->query('SELECT * FROM weeks ORDER BY date_from DESC LIMIT 60')->fetchAll());
      $wt = db()->prepare('SELECT * FROM weekly_targets WHERE week_id = ? AND bdo = ?');
      $weekly = array();
      foreach ($weeks as $w) {
        $rows = array();
        foreach ($bdos as $b) {
          $wt->execute(array((int)$w['id'], $b['username']));
          $tg = $wt->fetch();
          if (!$tg) { $rows[] = array('bdo' => $b['username'], 'name' => $b['name'], 'hasTargets' => false); continue; }
          $sc = week_score(week_actuals($w['date_from'], $w['date_to'], $b['username']), $tg,
                           week_base_remaining($w['month'], $b['username'], $w['date_from']));
          $rows[] = array('bdo' => $b['username'], 'name' => $b['name'], 'hasTargets' => true,
                          'score' => $sc['score'], 'award' => $sc['award'], 'awardLabel' => $sc['awardLabel'],
                          'kpis' => $sc['kpis']);
        }
        $weekly[] = array('week' => $w, 'rows' => $rows);
      }

      $months = array_reverse(db()->query('SELECT month, status FROM months ORDER BY month DESC LIMIT 24')->fetchAll());
      $mt = db()->prepare('SELECT * FROM bdo_targets WHERE month = ? AND bdo = ?');
      $monthly = array();
      foreach ($months as $m) {
        $rows = array();
        foreach ($bdos as $b) {
          $mt->execute(array($m['month'], $b['username']));
          $tg = $mt->fetch();
          if (!$tg) { $rows[] = array('bdo' => $b['username'], 'score' => null, 'hasTargets' => false); continue; }
          $sm = $b['specialty'] === 'activeness'
            ? bdo_score_specialist(bdo_scored_actuals($m['month'], $b['username']), $tg)
            : bdo_score(bdo_scored_actuals($m['month'], $b['username']), $tg);
          $rows[] = array('bdo' => $b['username'], 'score' => $sm['score'], 'hasTargets' => true);
        }
        $monthly[] = array('month' => $m['month'], 'status' => $m['status'], 'rows' => $rows);
      }
      audit($u['id'], 'fuel_report', 'weeks=' . count($weeks) . ' months=' . count($months));
      respond(array('generated' => date('Y-m-d H:i'), 'bdos' => $bdos, 'weekly' => $weekly, 'monthly' => $monthly));
    }

    case 'weekly_performance': {
      $u = require_auth();
      $wid = (int)num(isset($_GET['weekId']) ? $_GET['weekId'] : 0);
      $wq = db()->prepare('SELECT * FROM weeks WHERE id = ?');
      $wq->execute(array($wid));
      $week = $wq->fetch();
      if (!$week) fail('No such week', 404);
      $mine = !can($u, 'targets', 'v');
      if ($mine) {
        $bdos = array(array('username' => $u['username'], 'name' => $u['name']));
      } else {
        $bdos = db()->query('SELECT username, name FROM users WHERE role = "bdo" AND active = 1 ORDER BY username')->fetchAll();
      }
      $tq = db()->prepare('SELECT * FROM weekly_targets WHERE week_id = ? AND bdo = ?');
      $out = array();
      foreach ($bdos as $b) {
        $tq->execute(array($wid, $b['username']));
        $t = $tq->fetch();
        if (!$t) {
          $out[] = array('bdo' => $b['username'], 'name' => $b['name'], 'hasTargets' => false,
                         'score' => null, 'fuelPct' => null, 'kpis' => new stdClass());
          continue;
        }
        $sc = week_score(week_actuals($week['date_from'], $week['date_to'], $b['username']), $t,
                         week_base_remaining($week['month'], $b['username'], $week['date_from']));
        $out[] = array('bdo' => $b['username'], 'name' => $b['name'], 'hasTargets' => true,
                       'score' => $sc['score'], 'fuelPct' => $sc['fuelPct'], 'kpis' => $sc['kpis'],
                       'baseCount' => $sc['baseCount'], 'servedPct' => $sc['servedPct'],
                       'award' => $sc['award'], 'awardLabel' => $sc['awardLabel'],
                       'toFull' => $sc['toFull'], 'toHalf' => $sc['toHalf']);
      }
      usort($out, function ($a, $b) {
        $as = $a['score'] === null ? -1 : $a['score'];
        $bs = $b['score'] === null ? -1 : $b['score'];
        if ($as !== $bs) return $bs - $as;
        return strcmp($a['name'], $b['name']);
      });
      respond(array('week' => $week, 'rows' => $out, 'mine' => $mine));
    }

    /*
     * ===================== THE SLEEPING-AGENT SWEEP =====================
     *
     * The inactive list was a list: everyone could see it, nobody owned any
     * part of it, so it was worked at the edges - the easy agents, the near
     * ones - while the rest slept on. A list nobody owns is a list nobody
     * finishes.
     *
     * A sweep cuts it into equal shares, puts one officer's name on each, and
     * asks for an ANSWER on every agent - not a number at the end of the week.
     */

    /*
     * OM opens a sweep: every sleeping agent, split evenly, one week.
     *
     * Agents an earlier sweep already SETTLED are left out, so each round is
     * shorter than the last and the programme ends instead of asking the same
     * questions about the same people for ever. 'Blocked' is not settled - the
     * obstacle was reported, not cleared, and he comes back round.
     */
    case 'sweep_create': {
      $u = require_auth(); require_perm($u, 'agents', 'e');
      if (!is_manager($u)) fail('Management access only', 403);
      $from = trim((string)bval('from'));
      $to   = trim((string)bval('to'));
      $d = '/^\d{4}-\d{2}-\d{2}$/';
      if (!preg_match($d, $from) || !preg_match($d, $to)) fail('Give both dates as YYYY-MM-DD');
      if ($to < $from) fail('The week cannot end before it starts');
      if ((strtotime($to) - strtotime($from)) > 31 * 86400) fail('A sweep is meant to be about a week - that span is over a month');
      if (db()->query("SELECT id FROM sweeps WHERE status = 'OPEN' LIMIT 1")->fetch()) {
        fail('A sweep is already running. Close it before opening another - two live sweeps would give the same agent to two officers.');
      }
      $bdos = db()->query('SELECT username, name FROM users WHERE role = "bdo" AND active = 1 ORDER BY username')->fetchAll();
      if (!$bdos) fail('There are no active BDO accounts to share the work between');

      /* every sleeping agent an earlier sweep has not already settled */
      $aq = db()->query("SELECT a.id, a.acc, a.name, a.station FROM agents a
                         WHERE a.act_current = 'INACTIVE'
                           AND NOT EXISTS (SELECT 1 FROM sweep_items si
                                           WHERE si.agent_id = a.id
                                             AND si.outcome IN ('waked','never'))" . perf_station_sql('a', substr($from, 0, 7)) . "
                         ORDER BY a.station, a.name");
      $agents = $aq->fetchAll();
      if (!$agents) fail('No sleeping agents are waiting - every one of them has already been answered for');

      $label = mb_substr(trim((string)bval('label')), 0, 60);
      if ($label === '') $label = 'Sweep ' . $from;
      db()->prepare('INSERT INTO sweeps (label, month, date_from, date_to, created_by) VALUES (?,?,?,?,?)')
          ->execute(array($label, substr($from, 0, 7), $from, $to, $u['username']));
      $sid = (int)db()->lastInsertId();

      /*
       * EQUAL SHARES, dealt round-robin down a list already ordered by station.
       * Dealing a sorted list one at a time keeps each officer's share spread
       * across the same stations rather than handing one man every agent in a
       * far region - the shares stay equal in number AND comparable in travel.
       */
      $ins = db()->prepare('INSERT IGNORE INTO sweep_items (sweep_id, agent_id, bdo) VALUES (?,?,?)');
      $n = count($bdos); $i = 0; $per = array();
      foreach ($agents as $a) {
        $who = $bdos[$i % $n]['username'];
        $ins->execute(array($sid, (int)$a['id'], $who));
        if (!isset($per[$who])) $per[$who] = 0;
        $per[$who]++;
        $i++;
      }
      audit($u['id'], 'sweep_create', $label . ' ' . $from . '..' . $to . ' agents=' . count($agents) . ' bdos=' . $n);
      respond(array('ok' => true, 'id' => $sid, 'label' => $label, 'agents' => count($agents),
                    'bdos' => $n, 'per' => $per));
    }

    case 'sweep_close': {
      $u = require_auth(); require_perm($u, 'agents', 'e');
      if (!is_manager($u)) fail('Management access only', 403);
      $id = (int)num(bval('id'));
      db()->prepare("UPDATE sweeps SET status = 'CLOSED' WHERE id = ?")->execute(array($id));
      audit($u['id'], 'sweep_close', 'sweep=' . $id);
      respond(array('ok' => true));
    }

    /*
     * THE OFFICER'S OWN SHARE. His agents, his answers, nobody else's - a man
     * looking at a list of work is not helped by seeing everyone else's too.
     */
    case 'sweep_mine': {
      $u = require_auth();
      $sw = db()->query("SELECT * FROM sweeps WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1")->fetch();
      if (!$sw) respond(array('sweep' => null, 'items' => array()));
      $q = db()->prepare("SELECT si.id, si.agent_id, si.outcome, si.note, si.proof, si.done_at,
                                 a.acc, a.name, a.phone, a.branch, a.station, a.physical_location
                          FROM sweep_items si JOIN agents a ON a.id = si.agent_id
                          WHERE si.sweep_id = ? AND si.bdo = ?
                          ORDER BY (si.outcome = '') DESC, a.station, a.name");
      $q->execute(array((int)$sw['id'], $u['username']));
      $items = $q->fetchAll();
      $done = 0;
      foreach ($items as $it) if ($it['outcome'] !== '') $done++;
      respond(array('sweep' => $sw, 'items' => $items, 'total' => count($items), 'done' => $done,
                    'today' => date('Y-m-d')));
    }

    /*
     * ONE AGENT, ONE ANSWER. Three outcomes and no fourth.
     *
     * WAKED demands a receipt photo. It is the only outcome that flatters the
     * officer, and the only one the office would otherwise have to take purely
     * on trust - so it is the one that carries evidence. The other two cost him
     * nothing to report honestly, and demanding a photo of an agent who refused
     * to come back would only teach him to stop asking.
     *
     * NEVER and BLOCKED demand words instead, and the words are the point: what
     * the agent actually said, or what is in the way and what would clear it.
     * A tick with no sentence behind it is the report the office already had.
     */
    case 'sweep_report': {
      $u = require_auth();
      $itemId = (int)num(bval('itemId'));
      $outcome = strtolower(trim((string)bval('outcome')));
      if (!in_array($outcome, array('waked', 'never', 'blocked'), true)) fail('Choose one of the three answers');
      $q = db()->prepare('SELECT si.*, s.status FROM sweep_items si JOIN sweeps s ON s.id = si.sweep_id WHERE si.id = ?');
      $q->execute(array($itemId));
      $it = $q->fetch();
      if (!$it) fail('No such agent in this sweep', 404);
      if ($it['status'] !== 'OPEN') fail('That sweep is closed');
      if ($it['bdo'] !== $u['username'] && !is_manager($u)) fail('That agent was given to another officer', 403);

      $note = mb_substr(trim((string)bval('note')), 0, 500);
      $proof = (string)$it['proof'];
      if ($outcome === 'waked') {
        $img = (string)bval('proof');
        if ($img !== '') $proof = save_proof_image($img);
        if ($proof === '') fail('A photo of the receipts is needed to report him woken', 400, array('needProof' => true));
      } else {
        if ($note === '') {
          fail($outcome === 'never'
            ? 'Write what the agent said - his own words are the whole value of this answer'
            : 'Write what is blocking him and what would clear it');
        }
      }
      db()->prepare('UPDATE sweep_items SET outcome = ?, note = ?, proof = ?, done_at = NOW() WHERE id = ?')
          ->execute(array($outcome, $note, $proof, $itemId));
      audit($u['id'], 'sweep_report', 'sweep=' . $it['sweep_id'] . ' agent=' . $it['agent_id'] . ' ' . $outcome);
      respond(array('ok' => true, 'outcome' => $outcome));
    }

    /*
     * WHAT THE OFFICE SEES: who did what, today and over the sweep. Per officer
     * so the OM can tell a man who is working through his share from one who
     * has not started, and per day so a week of nothing is visible on Tuesday
     * rather than on Friday when it is too late to say anything.
     */
    case 'sweep_progress': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      $id = (int)num(isset($_GET['id']) ? $_GET['id'] : 0);
      $sw = $id > 0
        ? (function ($id) { $q = db()->prepare('SELECT * FROM sweeps WHERE id = ?'); $q->execute(array($id)); return $q->fetch(); })($id)
        : db()->query('SELECT * FROM sweeps ORDER BY id DESC LIMIT 1')->fetch();
      if (!$sw) respond(array('sweep' => null, 'rows' => array(), 'sweeps' => array()));
      $sid = (int)$sw['id'];
      $rq = db()->prepare("SELECT si.bdo, u.name,
                             COUNT(*) total,
                             SUM(si.outcome <> '') answered,
                             SUM(si.outcome = 'waked') waked,
                             SUM(si.outcome = 'never') never_back,
                             SUM(si.outcome = 'blocked') blocked,
                             SUM(DATE(si.done_at) = CURDATE()) today
                           FROM sweep_items si LEFT JOIN users u ON u.username = si.bdo
                           WHERE si.sweep_id = ? GROUP BY si.bdo, u.name ORDER BY answered DESC, si.bdo");
      $rq->execute(array($sid));
      $dq = db()->prepare("SELECT DATE(done_at) d, COUNT(*) n FROM sweep_items
                           WHERE sweep_id = ? AND done_at IS NOT NULL
                           GROUP BY DATE(done_at) ORDER BY d");
      $dq->execute(array($sid));
      $sweeps = db()->query('SELECT id, label, status, date_from, date_to FROM sweeps ORDER BY id DESC LIMIT 30')->fetchAll();
      respond(array('sweep' => $sw, 'rows' => $rq->fetchAll(), 'byDay' => $dq->fetchAll(), 'sweeps' => $sweeps));
    }

    /* Every answer with the agent AND the officer beside it, for the workbook. */
    case 'sweep_export': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      $id = (int)num(isset($_GET['id']) ? $_GET['id'] : 0);
      $sq = db()->prepare('SELECT * FROM sweeps WHERE id = ?');
      $sq->execute(array($id));
      $sw = $sq->fetch();
      if (!$sw) fail('No such sweep', 404);
      $q = db()->prepare("SELECT a.acc, a.name AS agent, a.phone, a.branch, a.station, a.physical_location,
                                 si.bdo, u.name AS bdo_name, u.station AS bdo_station,
                                 si.outcome, si.note, si.proof, si.done_at
                          FROM sweep_items si
                          JOIN agents a ON a.id = si.agent_id
                          LEFT JOIN users u ON u.username = si.bdo
                          WHERE si.sweep_id = ?
                          ORDER BY si.bdo, (si.outcome = '') DESC, a.name");
      $q->execute(array($id));
      respond(array('sweep' => $sw, 'rows' => $q->fetchAll()));
    }

    /* ================= DAILY BDO REPORTS ================= */

    /*
     * BDO types ONLY float + APK totals here. Serving, visits and activeness are
     * marked per-agent on the agent list (kpi_mark) - the ledger is the proof of
     * WHICH agent was handled by WHOM, and the next upload can flag mismatches.
     * (visited/waked columns stay for old rows; new saves store 0.)
     */
    case 'daily_report_save': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $date = (string)bval('date');
      if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) fail('Choose the date of the day');
      if ($date > date('Y-m-d')) fail('Cannot report a future date');
      if ($date < date('Y-m-d', strtotime('-2 days'))) fail('You can only report today or up to 2 days back');
      $month = substr($date, 0, 7);
      if (month_status($month) === 'CLOSED') fail('Month ' . $month . ' is closed');
      db()->prepare('INSERT INTO daily_reports (bdo, report_date, month, float_served, visited, waked, apk, note)
                     VALUES (?,?,?,?,?,?,?,?)
                     ON DUPLICATE KEY UPDATE float_served=VALUES(float_served), visited=VALUES(visited),
                       waked=VALUES(waked), apk=VALUES(apk), note=VALUES(note)')
          ->execute(array($u['username'], $date, $month, (int)num(bval('float')), (int)num(bval('visited')),
                          (int)num(bval('waked')), (int)num(bval('apk')), trim((string)bval('note'))));
      audit($u['id'], 'daily_report', $u['username'] . ' ' . $date);
      respond(array('ok' => true, 'date' => $date));
    }

    /* Everyone sees all BDOs' daily reports + late/missing status per working day. */
    case 'daily_reports_get': {
      $u = require_auth();
      if (!can($u, 'reports', 'v') && !can($u, 'mybase', 'v')) fail('No access', 403);
      /* a plain BDO sees ONLY his own report days; leaders/management see all */
      $mgmt = can($u, 'reports', 'e') || can($u, 'targets', 'v');
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      if ($mgmt) {
        $st = db()->prepare('SELECT * FROM daily_reports WHERE month = ? ORDER BY report_date, bdo');
        $st->execute(array($month));
      } else {
        $st = db()->prepare('SELECT * FROM daily_reports WHERE month = ? AND bdo = ? ORDER BY report_date');
        $st->execute(array($month, $u['username']));
      }
      $reports = array();
      foreach ($st->fetchAll() as $r) {
        $late = substr($r['created_at'], 0, 10) > $r['report_date']; // after 00:00 next day = LATE
        $reports[] = array('bdo' => $r['bdo'], 'date' => $r['report_date'], 'float' => (float)$r['float_served'],
                           'visited' => (int)$r['visited'], 'waked' => (int)$r['waked'], 'apk' => (int)$r['apk'],
                           'note' => $r['note'], 'late' => $late);
      }
      if ($mgmt) {
        $bdoRows = db()->query('SELECT username, name, working_days FROM users WHERE role = "bdo" AND active = 1 ORDER BY username')->fetchAll();
      } else {
        $bq = db()->prepare('SELECT username, name, working_days FROM users WHERE username = ?');
        $bq->execute(array($u['username']));
        $bdoRows = $bq->fetchAll();
      }
      $bdos = array();
      foreach ($bdoRows as $b) {
        $wd = working_days_for($b);
        $bdos[] = array('username' => $b['username'], 'name' => $b['name'], 'workingDays' => array_keys($wd));
      }
      respond(array('month' => $month, 'today' => date('Y-m-d'), 'reports' => $reports, 'bdos' => $bdos,
                    'globalWorkingDays' => setting_get('working_days', '1,2,3,4,5,6')));
    }

    /* Everyone sees the weighted ranking: who is on top this month (score only). */
    case 'bdo_rank_public': {
      $u = require_auth();
      if (!can($u, 'reports', 'v') && !can($u, 'mybase', 'v')) fail('No access', 403);
      $month = open_month();
      $tq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ?');
      $tq->execute(array($month));
      $targets = array();
      foreach ($tq->fetchAll() as $t) $targets[$t['bdo']] = $t;
      $bdos = db()->query('SELECT username, name, specialty FROM users WHERE role = "bdo" AND active = 1')->fetchAll();
      $out = array();
      foreach ($bdos as $b) {
        if (!isset($targets[$b['username']])) { $out[] = array('name' => $b['name'], 'bdo' => $b['username'], 'score' => null, 'flag' => 'none'); continue; }
        $s = $b['specialty'] === 'activeness'
          ? bdo_score_specialist(bdo_scored_actuals($month, $b['username']), $targets[$b['username']])
          : bdo_score(bdo_scored_actuals($month, $b['username']), $targets[$b['username']]);
        $out[] = array('name' => $b['name'], 'bdo' => $b['username'], 'score' => $s['score'], 'flag' => $s['flag']);
      }
      usort($out, function ($a, $b) {
        $as = $a['score'] === null ? -1 : $a['score'];
        $bs = $b['score'] === null ? -1 : $b['score'];
        return $bs - $as;
      });
      respond(array('month' => $month, 'rows' => $out));
    }

    /* ================= DAILY ROUTE PLANS (EAT clock) ================= */

    /* BDO writes today's route BEFORE 10:00 EAT; the team leader approves. */
    case 'route_plan_save': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $plan = mb_substr(trim((string)bval('plan')), 0, 2000);
      if ($plan === '') fail('Write the places you are going to visit');
      if ((int)date('G') >= 10) fail('Route plans close at 10:00 EAT - ask your team leader to assign one');
      $today = date('Y-m-d');
      $ex = db()->prepare('SELECT status FROM route_plans WHERE bdo = ? AND date = ?');
      $ex->execute(array($u['username'], $today));
      if (($row = $ex->fetch()) && $row['status'] !== 'PENDING') fail('Today\'s route is already ' . $row['status'] . ' - it cannot be changed');
      db()->prepare('INSERT INTO route_plans (bdo, date, plan) VALUES (?,?,?)
                     ON DUPLICATE KEY UPDATE plan = VALUES(plan), status = "PENDING", by_leader = "", note = ""')
          ->execute(array($u['username'], $today, $plan));
      specialist_touch_report($u);
      audit($u['id'], 'route_plan', $u['username'] . ' ' . $today);
      respond(array('ok' => true, 'date' => $today));
    }

    case 'route_plans_get': {
      $u = require_auth();
      $lead = can($u, 'reports', 'e');
      if ($lead) {
        $st = db()->prepare('SELECT * FROM route_plans WHERE date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) ORDER BY date DESC, bdo');
        $st->execute();
      } elseif (can($u, 'mybase', 'v')) {
        $st = db()->prepare('SELECT * FROM route_plans WHERE bdo = ? ORDER BY date DESC LIMIT 14');
        $st->execute(array($u['username']));
      } else fail('No access', 403);
      respond(array('today' => date('Y-m-d'), 'now' => date('H:i'), 'rows' => $st->fetchAll()));
    }

    /* Team leader approves/rejects a submitted route. */
    case 'route_plan_review': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      $id = (int)bval('id');
      $ok = bval('approve') ? 'APPROVED' : 'REJECTED';
      $note = mb_substr(trim((string)bval('note')), 0, 255);
      $d = db()->prepare('UPDATE route_plans SET status = ?, by_leader = ?, note = ? WHERE id = ?');
      $d->execute(array($ok, $u['username'], $note, $id));
      if (!$d->rowCount()) fail('Route not found', 404);
      audit($u['id'], 'route_review', 'id=' . $id . ' ' . $ok);
      respond(array('ok' => true, 'status' => $ok));
    }

    /* Team leader ASSIGNS a route to a BDO for today (overrides/creates). */
    case 'route_assign': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      $bdo = strtolower(trim((string)bval('bdo')));
      $plan = mb_substr(trim((string)bval('plan')), 0, 2000);
      if ($bdo === '' || $plan === '') fail('Pick the BDO and write the route');
      $ck = db()->prepare('SELECT 1 FROM users WHERE username = ? AND active = 1');
      $ck->execute(array($bdo));
      if (!$ck->fetch()) fail('Unknown member: ' . $bdo);
      db()->prepare('INSERT INTO route_plans (bdo, date, plan, status, by_leader) VALUES (?,?,?, "ASSIGNED", ?)
                     ON DUPLICATE KEY UPDATE plan = VALUES(plan), status = "ASSIGNED", by_leader = VALUES(by_leader)')
          ->execute(array($bdo, date('Y-m-d'), $plan, $u['username']));
      audit($u['id'], 'route_assign', $bdo . ': ' . mb_substr($plan, 0, 60));
      respond(array('ok' => true));
    }

    /* OM: default working days (Mon..Sat) + per-BDO override (e.g. Sunday man). */
    case 'working_days_save': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      $global = trim((string)bval('global'));
      if ($global !== '') {
        $days = array_filter(array_map('intval', explode(',', $global)), function ($d) { return $d >= 1 && $d <= 7; });
        if (!count($days)) fail('Pick at least one working day');
        setting_set('working_days', implode(',', $days));
      }
      $per = bval('perBdo', array());
      if (is_array($per)) {
        $up = db()->prepare('UPDATE users SET working_days = ? WHERE username = ? AND role = "bdo"');
        foreach ($per as $bdo => $csv) {
          $days = array_filter(array_map('intval', explode(',', (string)$csv)), function ($d) { return $d >= 1 && $d <= 7; });
          $up->execute(array(implode(',', $days), strtolower((string)$bdo)));
        }
      }
      audit($u['id'], 'working_days', 'updated');
      respond(array('ok' => true));
    }

    /* ================= OM BROADCAST MESSAGES ================= */

    case 'message_send': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      $body = trim((string)bval('body'));
      if ($body === '' || mb_strlen($body) > 500) fail('Message must be 1-500 characters');
      /* empty to = everyone; a username = only that member sees it */
      $to = strtolower(trim((string)bval('to')));
      if ($to !== '') {
        $ck = db()->prepare('SELECT 1 FROM users WHERE username = ? AND active = 1');
        $ck->execute(array($to));
        if (!$ck->fetch()) fail('Unknown member: ' . $to);
      }
      db()->prepare('INSERT INTO messages (from_user, to_user, body) VALUES (?,?,?)')->execute(array($u['username'], $to, $body));
      audit($u['id'], 'message_send', ($to !== '' ? 'to ' . $to . ': ' : '') . mb_substr($body, 0, 80));
      respond(array('ok' => true));
    }

    /* Sender manages his own messages: list with ids, edit, delete. */
    case 'messages_sent': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      $st = db()->prepare('SELECT id, to_user, body, at FROM messages WHERE from_user = ? ORDER BY id DESC LIMIT 20');
      $st->execute(array($u['username']));
      respond($st->fetchAll());
    }

    case 'message_update': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      $id = (int)bval('id');
      $body = trim((string)bval('body'));
      if ($body === '' || mb_strlen($body) > 500) fail('Message must be 1-500 characters');
      $st = db()->prepare('SELECT from_user FROM messages WHERE id = ?');
      $st->execute(array($id));
      $m = $st->fetch();
      if (!$m) fail('Message not found', 404);
      if ($m['from_user'] !== $u['username'] && $u['role'] !== 'superadmin') fail('You can only edit your own messages', 403);
      db()->prepare('UPDATE messages SET body = ? WHERE id = ?')->execute(array($body, $id));
      audit($u['id'], 'message_edit', 'id=' . $id);
      respond(array('ok' => true));
    }

    case 'message_delete': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      $id = (int)bval('id');
      $st = db()->prepare('SELECT from_user FROM messages WHERE id = ?');
      $st->execute(array($id));
      $m = $st->fetch();
      if (!$m) fail('Message not found', 404);
      if ($m['from_user'] !== $u['username'] && $u['role'] !== 'superadmin') fail('You can only delete your own messages', 403);
      db()->prepare('DELETE FROM messages WHERE id = ?')->execute(array($id));
      audit($u['id'], 'message_delete', 'id=' . $id);
      respond(array('ok' => true));
    }

    /* Lightweight member list so the OM can pick a message recipient. */
    case 'members_list': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      /* role travels too: the partner-award picker must offer BDOs only */
      $rows = db()->query('SELECT username, name, role FROM users WHERE active = 1 ORDER BY username')->fetchAll();
      respond($rows);
    }

    case 'messages_get': {
      $u = require_auth();
      /* everyone: broadcasts + personal; leaders (reports.e) ALSO see the
       * "mgmt" box - BDO market complaints/opinions/suggestions. Newest first;
       * rows the user dismissed are gone for HIM only. */
      $lead = can($u, 'reports', 'e');
      $sql = 'SELECT m.id, m.from_user, m.to_user, m.kind, m.reply_to, m.body, m.at
              FROM messages m
              LEFT JOIN msg_hidden h ON h.message_id = m.id AND h.username = ?
              WHERE h.message_id IS NULL AND (m.to_user = "" OR m.to_user = ?' . ($lead ? ' OR m.to_user = "mgmt"' : '') . ')
              ORDER BY m.id DESC LIMIT 30';
      $st = db()->prepare($sql);
      $st->execute(array($u['username'], $u['username']));
      respond($st->fetchAll());
    }

    /* Unread count for the Messages nav badge. Messages no longer sit on the
     * dashboard, so this is how a member still notices a new one. His own sent
     * messages never count as unread against him. */
    case 'messages_unread': {
      $u = require_auth();
      $lead = can($u, 'reports', 'e');
      $sql = 'SELECT COUNT(*) c FROM messages m
              LEFT JOIN msg_hidden h ON h.message_id = m.id AND h.username = ?
              WHERE h.message_id IS NULL AND m.from_user <> ?
                AND (m.to_user = "" OR m.to_user = ?' . ($lead ? ' OR m.to_user = "mgmt"' : '') . ')
                AND (? IS NULL OR m.at > ?)';
      $seen = $u['msgs_seen_at'];
      $st = db()->prepare($sql);
      $st->execute(array($u['username'], $u['username'], $u['username'], $seen, $seen));
      /* The office notice rides on the badge poll everyone already runs, so a
       * warning reaches a man mid-shift instead of waiting for him to reload. */
      respond(array('unread' => (int)$st->fetch()['c'],
                    'notice' => json_decode(setting_get('office_notice', ''), true),
                    /* his branches' share of the month's commission, or null
                     * until the office itself has cleared 50% */
                    'branchShare' => branch_share_for($u, open_month())));
    }

    /* Opening the Messages tab marks everything up to now as read. */
    case 'messages_seen': {
      $u = require_auth();
      db()->prepare('UPDATE users SET msgs_seen_at = NOW() WHERE id = ?')->execute(array($u['id']));
      respond(array('ok' => true));
    }

    /* Reader hides a message from HIS inbox (sender's copy is untouched). */
    case 'message_dismiss': {
      $u = require_auth();
      $id = (int)bval('id');
      db()->prepare('INSERT IGNORE INTO msg_hidden (message_id, username) VALUES (?,?)')->execute(array($id, $u['username']));
      respond(array('ok' => true));
    }

    /* Any member replies to a message he received - lands in the sender's box. */
    case 'message_reply': {
      $u = require_auth();
      $id = (int)bval('id');
      $body = trim((string)bval('body'));
      if ($body === '' || mb_strlen($body) > 500) fail('Reply must be 1-500 characters');
      $st = db()->prepare('SELECT from_user FROM messages WHERE id = ?');
      $st->execute(array($id));
      $m = $st->fetch();
      if (!$m) fail('Message not found', 404);
      db()->prepare('INSERT INTO messages (from_user, to_user, body, kind, reply_to) VALUES (?,?,?, "reply", ?)')
          ->execute(array($u['username'], $m['from_user'], $body, $id));
      audit($u['id'], 'message_reply', 'to ' . $m['from_user']);
      respond(array('ok' => true));
    }

    /* BDO writes market complaints / opinions / suggestions - visible to the
     * team leader and operational manager (the "mgmt" box). */
    case 'feedback_send': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $body = trim((string)bval('body'));
      if ($body === '' || mb_strlen($body) > 500) fail('Write 1-500 characters');
      db()->prepare('INSERT INTO messages (from_user, to_user, body, kind) VALUES (?, "mgmt", ?, "feedback")')
          ->execute(array($u['username'], $body));
      audit($u['id'], 'feedback', mb_substr($body, 0, 80));
      respond(array('ok' => true));
    }

    /* ================= FLOAT SHORTAGE (management-only visibility) ================= */

    case 'shortage_save': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $amount = (int)num(bval('amount'));
      $reason = trim((string)bval('reason'));
      if ($amount <= 0 || $reason === '') fail('Enter the amount and the reason');
      db()->prepare('INSERT INTO float_shortages (bdo, month, amount, reason, recover_by, notified)
                     VALUES (?,?,?,?,?,?)')
          ->execute(array($u['username'], open_month(), $amount, $reason,
                          trim((string)bval('recoverBy')), bval('notified') ? 1 : 0));
      audit($u['id'], 'float_shortage', $u['username'] . ' ' . $amount);
      respond(array('ok' => true));
    }

    case 'shortages_get': {
      $u = require_auth();
      $isLeader = can($u, 'reports', 'e'); /* team leader / OM: sees + approves everything */
      if (!$isLeader && !can($u, 'targets', 'v')) fail('No access', 403);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      if ($isLeader) {
        /* leader view: everything, PENDING first, with the approve button data */
        $st = db()->prepare('SELECT id, bdo, amount, reason, recover_by, notified, status, approved_by, at
                             FROM float_shortages WHERE month = ? ORDER BY (status = "PENDING") DESC, id DESC');
      } else {
        /* top management sees only what the team leader has APPROVED */
        $st = db()->prepare('SELECT id, bdo, amount, reason, recover_by, notified, status, approved_by, at
                             FROM float_shortages WHERE month = ? AND status = "APPROVED" ORDER BY id DESC');
      }
      $st->execute(array($month));
      respond($st->fetchAll());
    }

    /* Team leader clears a shortage report before top management sees it. */
    case 'shortage_approve': {
      $u = require_auth(); require_perm($u, 'reports', 'e');
      $id = (int)bval('id');
      $d = db()->prepare('UPDATE float_shortages SET status = "APPROVED", approved_by = ? WHERE id = ? AND status = "PENDING"');
      $d->execute(array($u['username'], $id));
      if (!$d->rowCount()) fail('Shortage not found or already approved', 404);
      audit($u['id'], 'shortage_approve', 'id=' . $id);
      respond(array('ok' => true));
    }

    /* ================= FLAGS (upload cross-check) & RANKINGS ================= */

    /* Visible to ALL members; ranked most-flagged first. */
    /* ================= COMBINED ("virtual") PERFORMANCE =================
     * ONE window that puts the office file and the BDOs' live field work side
     * by side and adds them up WITHOUT counting anything twice.
     *
     * The no-double-count guarantee is structural, not arithmetic: the ledger
     * `agent_month_kpi` carries UNIQUE(month, agent_id, kpi), so a given agent
     * can hold ONE credit for a KPI in a month no matter how many uploads
     * mention him or how many times he is tapped. The first credit wins and the
     * rest are ignored. Counting ledger rows is therefore already the union of
     * both worlds - `file` and `live` below are disjoint sets whose sum is the
     * true combined figure.
     *
     * Read this next to the plain dashboard: that one answers "what did the
     * office file say", this one answers "what did we actually do".
     */
    /*
     * THE OFFICER WINDOW.
     *
     * One row per BDO: the size of the round he was given, how much of it he
     * has covered, what he is scoring against his own target - and, because
     * that is where the money actually is, how many of the HIGH EARNERS in his
     * round he has served and how many are still untouched.
     *
     * "He served 40 agents" says nothing on its own. 40 of 45 is a month nearly
     * finished; 40 of 400 is barely started; and 40 that are all LIST F while
     * six LIST A earners sit unvisited is a month spent on the wrong agents.
     * The OM needs those three facts side by side, for every officer, on one
     * screen - which is what this returns.
     */
    /*
     * THE MONTH'S KPI SET-UP - read it, and save it.
     *
     * Which KPIs count this month, which spreadsheet column each is read from,
     * and how to read it. Saving is per month, so changing September never
     * rewrites what August was scored on.
     */
    case 'kpi_config_get': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $cfg = kpi_config($month);
      /* the headers the last uploaded file actually carried, so the OM maps
       * against what is really in the spreadsheet instead of guessing */
      $heads = json_decode(setting_get('last_upload_headers', '[]'), true);
      respond(array('month' => $month,
                    'saved' => setting_get('kpi_config_' . $month, '') !== '',
                    'kpis' => array_values(array_map(function ($k, $d) {
                      $d['key'] = $k; return $d;
                    }, array_keys($cfg['kpis']), $cfg['kpis'])),
                    'custom' => array_values($cfg['custom']),
                    'readModes' => kpi_read_modes(),
                    'fileHeaders' => is_array($heads) ? $heads : array()));
    }

    case 'kpi_config_save': {
      $u = require_auth(); require_perm($u, 'targets', 'e');
      $month = (string)bval('month');
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Provide month as YYYY-MM');
      if (month_status($month) === 'CLOSED') fail('Month ' . $month . ' is closed - its KPIs cannot be changed');

      $modes = kpi_read_modes();
      $out = array('kpis' => array(), 'custom' => array());
      foreach ((array)bval('kpis', array()) as $k) {
        if (!is_array($k) || empty($k['key'])) continue;
        $key = (string)$k['key'];
        if (!isset(kpi_builtin_defs()[$key])) continue;
        $out['kpis'][$key] = array(
          'on'   => !empty($k['on']),
          'cols' => mb_substr(trim((string)(isset($k['cols']) ? $k['cols'] : '')), 0, 400),
          'read' => isset($modes[(string)($k['read'] ?? '')]) ? (string)$k['read'] : kpi_builtin_defs()[$key]['read'],
        );
      }
      $seen = array();
      foreach ((array)bval('custom', array()) as $c) {
        if (!is_array($c)) continue;
        $label = trim((string)(isset($c['label']) ? $c['label'] : ''));
        if ($label === '') continue;
        $key = kpi_custom_key(!empty($c['key']) ? $c['key'] : $label);
        if ($key === '' || isset($seen[$key])) continue;
        $seen[$key] = true;
        $out['custom'][] = array(
          'key'    => $key,
          'label'  => mb_substr($label, 0, 60),
          'on'     => !empty($c['on']),
          'cols'   => mb_substr(trim((string)(isset($c['cols']) ? $c['cols'] : '')), 0, 400),
          'read'   => isset($modes[(string)($c['read'] ?? '')]) ? (string)$c['read'] : 'number',
          'match'  => mb_substr(trim((string)(isset($c['match']) ? $c['match'] : '')), 0, 40),
          'target' => (float)(isset($c['target']) ? $c['target'] : 0),
          'weight' => max(0, min(100, (int)(isset($c['weight']) ? $c['weight'] : 0))),
        );
      }
      setting_set('kpi_config_' . $month, json_encode($out));
      audit($u['id'], 'kpi_config', $month . ': ' . count($out['kpis']) . ' built-in, ' . count($out['custom']) . ' custom');
      respond(array('ok' => true, 'month' => $month));
    }

    /*
     * DRY RUN: read a sample of rows with the CURRENT set-up and report what
     * each KPI found, so the OM can see a column mapping working (or reading
     * nothing) before he trusts a month to it.
     */
    case 'kpi_config_test': {
      $u = require_auth(); require_perm($u, 'targets', 'v');
      rate_limit($u['username'], 'kpi_test', 40, 300);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)bval('month')) ? bval('month') : open_month();
      $rows = (array)bval('rows', array());
      if (!count($rows)) fail('Pick the Excel file to test against');
      $rows = array_slice($rows, 0, 400);
      $cfg = kpi_config($month);
      $req = setting_get('apk_required_version', '2.0');

      $heads = array();
      foreach ($rows as $r) { if (is_array($r)) { foreach (array_keys($r) as $h) $heads[(string)$h] = true; } }
      $heads = array_keys($heads);
      setting_set('last_upload_headers', json_encode(array_slice($heads, 0, 120)));

      $res = array();
      foreach (array_merge($cfg['kpis'], $cfg['custom']) as $key => $def) {
        if (empty($def['on'])) { $res[] = array('key' => $key, 'label' => $def['label'], 'off' => true); continue; }
        $found = 0; $total = 0.0; $sample = '';
        foreach ($rows as $r) {
          if (!is_array($r)) continue;
          $raw = kpi_cell($r, $def);
          if (trim((string)$raw) !== '' && $sample === '') $sample = (string)$raw;
          if (trim((string)$raw) !== '') $found++;
          $total += (float)kpi_value($r, $def, $req);
        }
        $res[] = array('key' => $key, 'label' => $def['label'], 'off' => false,
                       'cols' => $def['cols'], 'read' => $def['read'],
                       'matched' => $found, 'rows' => count($rows),
                       'value' => $total, 'sample' => mb_substr($sample, 0, 40));
      }
      respond(array('month' => $month, 'rows' => count($rows), 'headers' => $heads, 'results' => $res));
    }

    case 'bdos': {
      $u = require_auth(); require_officer_view($u);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $station = isset($_GET['station']) ? strtoupper(trim((string)$_GET['station'])) : station_scope($u);
      $stF = $station !== '' ? ' AND a.station = ?' : perf_station_sql('a', $month);
      $stV = $station !== '' ? array($station) : array();

      /* every active officer, so one with an empty round still shows up as a
       * row reading zero rather than vanishing from the OM's list entirely */
      $who = array();
      foreach (db()->query("SELECT username, name, specialty FROM users WHERE role = 'bdo' AND active = 1 ORDER BY name")->fetchAll() as $r) {
        $who[$r['username']] = array(
          'bdo' => $r['username'], 'name' => $r['name'] !== '' ? $r['name'] : $r['username'],
          'specialty' => $r['specialty'],
          'base' => 0, 'served' => 0, 'left' => 0, 'coverage' => null,
          'he' => 0, 'heServed' => 0, 'heLeft' => 0,
          'bands' => array('A' => 0, 'B' => 0, 'C' => 0, 'D' => 0, 'E' => 0, 'F' => 0),
          'bandsLeft' => array('A' => 0, 'B' => 0, 'C' => 0, 'D' => 0, 'E' => 0, 'F' => 0),
          'score' => null, 'flag' => null, 'flags' => 0, 'hasTargets' => false,
        );
      }

      /* his whole round in one sweep: every agent, whether he is served, and
       * which high-earner band he sits in */
      $bandMap = he_band_map();
      $q = db()->prepare("SELECT b.bdo, a.acc,
                            EXISTS(SELECT 1 FROM agent_month_kpi k
                                   WHERE k.month = b.month AND k.agent_id = b.agent_id AND k.kpi = 'served') srv
                          FROM base b JOIN agents a ON a.id = b.agent_id
                          WHERE b.month = ? AND b.bdo NOT IN ('partners','unassigned')" . $stF);
      $q->execute(array_merge(array($month), $stV));
      foreach ($q->fetchAll() as $r) {
        $b = $r['bdo'];
        if (!isset($who[$b])) continue;                 /* left the company mid-month */
        $band = isset($bandMap[$r['acc']]) ? $bandMap[$r['acc']] : 'F';
        $srv = (int)$r['srv'] === 1;
        $who[$b]['base']++;
        if ($srv) $who[$b]['served']++;
        $who[$b]['bands'][$band]++;
        /* F means "not on the high-earner list at all" - never counted as one */
        if ($band !== 'F') {
          $who[$b]['he']++;
          if ($srv) $who[$b]['heServed']++; else $who[$b]['bandsLeft'][$band]++;
        }
      }

      /* flags standing against each of them right now */
      $fq = db()->prepare('SELECT bdo, COUNT(*) c FROM flags WHERE month = ? GROUP BY bdo');
      $fq->execute(array($month));
      foreach ($fq->fetchAll() as $r) if (isset($who[$r['bdo']])) $who[$r['bdo']]['flags'] = (int)$r['c'];

      /* his weighted score against the target the OM set him */
      $tq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ? AND bdo = ?');
      foreach ($who as $b => $row) {
        $tq->execute(array($month, $b));
        if (!($tg = $tq->fetch())) continue;
        $sc = $row['specialty'] === 'activeness'
            ? bdo_score_specialist(bdo_scored_actuals($month, $b), $tg)
            : bdo_score(bdo_scored_actuals($month, $b), $tg);
        $who[$b]['hasTargets'] = true;
        $who[$b]['score'] = $sc['score'];
        $who[$b]['flag'] = $sc['flag'];
      }

      foreach ($who as $b => $row) {
        $who[$b]['left'] = max(0, $row['base'] - $row['served']);
        $who[$b]['heLeft'] = max(0, $row['he'] - $row['heServed']);
        $who[$b]['coverage'] = $row['base'] > 0 ? (int)round($row['served'] / $row['base'] * 100) : null;
      }
      $rows = array_values($who);
      /* the officer sitting on the most untouched money comes first - he is the
       * one the OM has to talk to today */
      usort($rows, function ($x, $y) {
        if ($y['heLeft'] !== $x['heLeft']) return $y['heLeft'] - $x['heLeft'];
        return $y['base'] - $x['base'];
      });

      $tot = array('base' => 0, 'served' => 0, 'he' => 0, 'heServed' => 0, 'heLeft' => 0, 'flags' => 0);
      foreach ($rows as $r) foreach ($tot as $k2 => $v2) $tot[$k2] += $r[$k2];

      respond(array('month' => $month, 'monthStatus' => month_status($month), 'station' => $station,
                    'rows' => $rows, 'totals' => $tot, 'hasHighEarners' => count($bandMap) > 0));
    }

    /* The OM sets the proof rule on ONE officer. Empty puts him back under the
     * office rule rather than freezing him at whatever it happened to be. */
    case 'bdo_rules_save': {
      $u = require_auth(); require_manager($u);
      $bdo = strtolower(trim((string)bval('bdo')));
      if ($bdo === '') fail('Which BDO?');
      $q = db()->prepare("SELECT username FROM users WHERE username = ? AND role = 'bdo'");
      $q->execute(array($bdo));
      if (!$q->fetch()) fail('No such BDO', 404);
      $sr = trim((string)bval('serveReceipt'));
      $wr = trim((string)bval('wakeReceipt'));
      $pc = trim((string)bval('partnerClaim'));
      if (!in_array($sr, array('', 'required', 'optional'), true)) fail('Bad serving rule');
      if (!in_array($wr, array('', 'photo', 'photo_or_note'), true)) fail('Bad waking rule');
      if (!in_array($pc, array('', 'allow'), true)) fail('Bad partner rule');
      db()->prepare('UPDATE users SET serve_receipt = ?, wake_receipt = ?, partner_claim = ? WHERE username = ?')
          ->execute(array($sr, $wr, $pc, $bdo));
      audit($u['id'], 'bdo_rules', $bdo . ' serve=' . ($sr ?: 'office') . ' wake=' . ($wr ?: 'office') .
                                  ' partner=' . ($pc === 'allow' ? 'MAY TAKE PARTNER WORK' : 'om-only'));
      respond(array('ok' => true, 'bdo' => $bdo,
                    'serveReceipt' => $sr, 'wakeReceipt' => $wr, 'partnerClaim' => $pc,
                    'effectiveServe' => $sr !== '' ? $sr : setting_get('serve_receipt', 'optional'),
                    'effectiveWake' => $wr !== '' ? $wr : setting_get('wake_receipt', 'photo')));
    }

    /* One officer, opened from the window above: the high earners in his round
     * split into served and still-untouched (the OM's first question), with his
     * whole base underneath. */
    case 'bdo_detail': {
      $u = require_auth(); require_officer_view($u);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $bdo = strtolower(trim((string)($_GET['bdo'] ?? '')));
      if ($bdo === '') fail('Which BDO?');
      $station = isset($_GET['station']) ? strtoupper(trim((string)$_GET['station'])) : station_scope($u);
      $stF = $station !== '' ? ' AND a.station = ?' : perf_station_sql('a', $month);
      $stV = $station !== '' ? array($station) : array();

      $uq = db()->prepare('SELECT username, name, specialty, serve_receipt, wake_receipt, partner_claim FROM users WHERE username = ?');
      $uq->execute(array($bdo));
      $who = $uq->fetch();
      if (!$who) fail('No such BDO', 404);

      $bandMap = he_band_map();
      $q = db()->prepare("SELECT a.id, a.acc, a.name, a.phone, a.branch, a.physical_location, a.station, a.act_current,
                            k.at served_at, k.bdo served_by, (k.agent_id IS NOT NULL) srv
                          FROM base b
                          JOIN agents a ON a.id = b.agent_id
                          LEFT JOIN agent_month_kpi k
                                 ON k.month = b.month AND k.agent_id = b.agent_id AND k.kpi = 'served'
                          WHERE b.month = ? AND b.bdo = ?" . $stF . "
                          ORDER BY a.name");
      $q->execute(array_merge(array($month, $bdo), $stV));

      $heServed = array(); $heLeft = array(); $base = array();
      foreach ($q->fetchAll() as $r) {
        $band = isset($bandMap[$r['acc']]) ? $bandMap[$r['acc']] : 'F';
        $row = array('id' => (int)$r['id'], 'acc' => $r['acc'], 'name' => $r['name'],
                     'phone' => $r['phone'], 'branch' => $r['branch'], 'location' => $r['physical_location'],
                     'station' => $r['station'], 'active' => $r['act_current'],
                     'band' => $band, 'served' => (int)$r['srv'] === 1,
                     'servedAt' => $r['served_at'] ? substr($r['served_at'], 0, 16) : '',
                     'servedBy' => $r['served_by'] ? $r['served_by'] : '');
        $base[] = $row;
        if ($band !== 'F') { if ($row['served']) $heServed[] = $row; else $heLeft[] = $row; }
      }
      /* biggest earners first in both columns - the OM reads down from the top
       * and stops when the names stop being worth a special trip */
      $byBand = function ($x, $y) {
        $o = array('A' => 0, 'B' => 1, 'C' => 2, 'D' => 3, 'E' => 4, 'F' => 5);
        if ($o[$x['band']] !== $o[$y['band']]) return $o[$x['band']] - $o[$y['band']];
        return strcmp($x['name'], $y['name']);
      };
      usort($heServed, $byBand); usort($heLeft, $byBand);

      $fq = db()->prepare('SELECT kpi, COUNT(*) c FROM flags WHERE month = ? AND bdo = ? GROUP BY kpi');
      $fq->execute(array($month, $bdo));
      $flags = array();
      foreach ($fq->fetchAll() as $r) $flags[$r['kpi']] = (int)$r['c'];

      $perf = null;
      $tq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ? AND bdo = ?');
      $tq->execute(array($month, $bdo));
      if ($tg = $tq->fetch()) {
        $perf = $who['specialty'] === 'activeness'
              ? bdo_score_specialist(bdo_scored_actuals($month, $bdo), $tg)
              : bdo_score(bdo_scored_actuals($month, $bdo), $tg);
      }

      $servedTotal = 0;
      foreach ($base as $r) if ($r['served']) $servedTotal++;
      respond(array('month' => $month, 'bdo' => $bdo,
                    'name' => $who['name'] !== '' ? $who['name'] : $who['username'],
                    'specialty' => $who['specialty'],
                    'rules' => array(
                      'serveReceipt' => (string)$who['serve_receipt'],
                      'partnerClaim' => (string)$who['partner_claim'],
                      'wakeReceipt' => (string)$who['wake_receipt'],
                      'officeServe' => setting_get('serve_receipt', 'optional'),
                      'officeWake' => setting_get('wake_receipt', 'photo')),
                    'base' => $base, 'baseCount' => count($base), 'servedCount' => $servedTotal,
                    'heServed' => $heServed, 'heLeft' => $heLeft,
                    'flags' => $flags, 'performance' => $perf));
    }

    /*
     * THE HIGH-EARNER REPORT, for one officer or for the whole team.
     *
     * The same split the officer window shows on screen - served against still
     * untouched, biggest list first - but as data the OM can hand to somebody:
     * a workbook with a sheet per officer, or a Word document he can print and
     * carry into a meeting.
     */
    /*
     * HIGH EARNERS NOBODY HAS SERVED - INCLUDING THE ONES NOBODY OWNS.
     *
     * he_report answers nearly the same question, but it reads FROM base: an
     * agent in nobody's round is in nobody's report. Those are exactly the ones
     * worth finding - real money sitting in the list with no officer's name
     * against it, invisible precisely because it belongs to no one.
     *
     * So this starts from the high-earner list itself and hangs the round off
     * it, rather than the other way round. An unowned agent still appears, with
     * the BDO column left BLANK - which is the OM's cue to give him to
     * somebody.
     */
    case 'he_not_served': {
      $u = require_auth(); require_officer_view($u);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $station = isset($_GET['station']) ? strtoupper(trim((string)$_GET['station'])) : station_scope($u);
      /* An account on the high-earner list that the office has never created as
       * an agent has no station of its own. A station filter must not hide it:
       * money the office does not even have a record for is the worst kind to
       * drop out of the report. */
      $stF = $station !== '' ? ' AND (a.station = ? OR a.id IS NULL)' : perf_station_sql('a', $month);
      $stV = $station !== '' ? array($station) : array();
      /*
       * THE COMMISSION BAND THE OM ASKS FOR - any two numbers, not only the
       * fixed A to E lists. Either side may be left open. The two are put in
       * order whichever way round they were typed: '1,000,000 to 500,000' is
       * a band, not an empty result, and refusing it would only make a man
       * retype what he plainly meant.
       */
      $lo = trim((string)($_GET['min'] ?? ''));
      $hi = trim((string)($_GET['max'] ?? ''));
      $min = $lo === '' ? null : (int)round((float)num($lo));
      $max = $hi === '' ? null : (int)round((float)num($hi));
      if ($min !== null && $max !== null && $min > $max) { $sw = $min; $min = $max; $max = $sw; }
      $cF = ''; $cV = array();
      if ($min !== null) { $cF .= ' AND h.commission >= ?'; $cV[] = $min; }
      if ($max !== null) { $cF .= ' AND h.commission <= ?'; $cV[] = $max; }
      $sql = "SELECT h.acc, h.commission, h.name he_name, h.station he_station,
                     a.id agent_id, a.name, a.phone, a.branch, a.station, a.physical_location, a.act_current,
                     b.bdo, u2.name bdo_name
              FROM high_earners h
              LEFT JOIN agents a ON a.acc = h.acc
              LEFT JOIN base b ON b.month = ? AND b.agent_id = a.id AND b.bdo NOT IN ('partners','unassigned')
              LEFT JOIN users u2 ON u2.username = b.bdo
              WHERE NOT EXISTS (SELECT 1 FROM agent_month_kpi k
                                WHERE k.month = ? AND k.agent_id = a.id AND k.kpi = 'served')" . $stF . $cF .
             ' ORDER BY h.commission DESC';
      $q = db()->prepare($sql);
      $q->execute(array_merge(array($month, $month), $stV, $cV));
      $bandMap = he_band_map();
      $rows = array(); $noBdo = 0;
      foreach ($q->fetchAll() as $r) {
        if (trim((string)$r['bdo']) === '') $noBdo++;
        $rows[] = array(
          'band' => isset($bandMap[$r['acc']]) ? $bandMap[$r['acc']] : 'F',
          'acc' => $r['acc'], 'commission' => (float)$r['commission'],
          'name' => trim((string)$r['name']) !== '' ? $r['name'] : (string)$r['he_name'],
          'phone' => (string)$r['phone'], 'branch' => (string)$r['branch'],
          'station' => trim((string)$r['station']) !== '' ? $r['station'] : (string)$r['he_station'],
          'location' => (string)$r['physical_location'],
          'active' => (string)$r['act_current'],
          'inSystem' => $r['agent_id'] !== null,
          /* blank on purpose when nobody holds him */
          'bdo' => (string)$r['bdo'], 'bdoName' => (string)$r['bdo_name']);
      }
      respond(array('month' => $month, 'station' => $station, 'rows' => $rows,
                    'total' => count($rows), 'noBdo' => $noBdo, 'min' => $min, 'max' => $max,
                    'generatedAt' => date('Y-m-d H:i')));
    }

    /*
     * WHY THE ROUNDS ARE THE SIZE THEY ARE.
     *
     * 'He has served for months and his base is still small' could not be
     * answered from any screen, because every gate that keeps an agent out of a
     * round is invisible once it has done its work: no physical location, no
     * officer named in the file, marked won't-return, never served by anybody.
     * Each one is defensible on its own and together they can empty a round.
     *
     * So they are counted, in one place, for one month. The number that
     * usually explains it is fileNamed: if the uploaded files name an officer
     * against almost nobody, there is no portfolio to hand out and a round can
     * only ever hold the agents that officer personally served.
     */
    /*
     * THE BRANCHES, AND WHO HOLDS THEM.
     *
     * Built from the agents themselves rather than a list somebody maintains,
     * so a branch that appears in a file appears here the same day - there is
     * no second place to keep up to date, and no way to have a branch full of
     * agents that the assignment screen has never heard of.
     */
    case 'branches_get': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      /* a branch made only of agents in a station no longer worked is not on
       * the list - there is nothing in it to assign */
      $rows = db()->query("SELECT TRIM(branch) branch, COUNT(*) agents,
                                  SUM(act_current = 'ACTIVE') active
                           FROM agents WHERE TRIM(branch) <> ''" . perf_station_sql('agents', open_month()) . "
                           GROUP BY TRIM(branch) ORDER BY agents DESC")->fetchAll();
      $own = branch_owner_map();
      $bdos = db()->query('SELECT username, name FROM users WHERE role = "bdo" AND active = 1 ORDER BY name')->fetchAll();
      $out = array(); $held = 0; $agentsHeld = 0;
      foreach ($rows as $r) {
        $k = strtolower(trim((string)$r['branch']));
        $who = isset($own[$k]) ? $own[$k] : '';
        if ($who !== '') { $held++; $agentsHeld += (int)$r['agents']; }
        $out[] = array('branch' => $r['branch'], 'agents' => (int)$r['agents'],
                       'active' => (int)$r['active'], 'bdo' => $who);
      }
      respond(array('branches' => $out, 'bdos' => $bdos, 'held' => $held,
                    'agentsHeld' => $agentsHeld, 'total' => count($out)));
    }

    /* One branch, one officer. Blank hands it back to nobody. */
    case 'branch_assign_save': {
      $u = require_auth(); require_perm($u, 'agents', 'e');
      if (!is_manager($u)) fail('Management access only', 403);
      $branch = mb_substr(trim((string)bval('branch')), 0, 128);
      $bdo = strtolower(trim((string)bval('bdo')));
      if ($branch === '') fail('Which branch?');
      if ($bdo !== '') {
        $ck = db()->prepare("SELECT 1 FROM users WHERE username = ? AND role = 'bdo' AND active = 1");
        $ck->execute(array($bdo));
        if (!$ck->fetch()) fail('No such BDO');
        db()->prepare('INSERT INTO bdo_branches (branch, bdo, by_user) VALUES (?,?,?)
                       ON DUPLICATE KEY UPDATE bdo = VALUES(bdo), by_user = VALUES(by_user), at = NOW()')
            ->execute(array($branch, $bdo, $u['username']));
      } else {
        db()->prepare('DELETE FROM bdo_branches WHERE branch = ?')->execute(array($branch));
      }
      /* the rounds follow the assignment immediately - an OM who has to wait
       * until next month to see it will assume it did not work */
      $sync = sync_branch_base(open_month());
      audit($u['id'], 'branch_assign', $branch . ' -> ' . ($bdo !== '' ? $bdo : 'nobody') .
                                       ' (moved ' . $sync['moved'] . ', added ' . $sync['added'] . ')');
      respond(array('ok' => true, 'branch' => $branch, 'bdo' => $bdo, 'sync' => $sync));
    }

    /*
     * THE PREPARED AGENT REPORT - the document the office already hands out.
     *
     * Built to the shape of the workbook the OM was making by hand: a header
     * block with the totals and how they compare with the whole network, a
     * breakdown by branch (or by officer, on the overall copy), the priority
     * line, and then every agent with his serving, visiting and activeness.
     *
     * THE AGENT LIST IS ORDERED BY COMMISSION, HIGHEST FIRST, AND THE
     * COMMISSION IS NOT IN IT. An officer works down a list, so the order is
     * the instruction - but the amount each agent earns the company is not his
     * to know, and printing it would turn a work list into a rank of who is
     * worth calling. The No. column carries the priority instead.
     */
    case 'agent_report': {
      $u = require_auth();
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $who = strtolower(trim((string)($_GET['bdo'] ?? '')));
      $isMgr = is_manager($u);
      /* an officer may pull his own copy and nobody else's */
      if (!$isMgr) {
        if (!can($u, 'mybase', 'v')) fail('No access', 403);
        $who = $u['username'];
      }

      $q = db()->prepare("SELECT a.acc, a.name, a.phone, TRIM(a.branch) branch, a.act_current,
                                 COALESCE(h.commission, 0) commission,
                                 EXISTS(SELECT 1 FROM agent_month_kpi k
                                        WHERE k.month = ? AND k.agent_id = a.id AND k.kpi = 'served') srv,
                                 EXISTS(SELECT 1 FROM agent_month_kpi k2
                                        WHERE k2.month = ? AND k2.agent_id = a.id AND k2.kpi = 'visit') vis
                          FROM agents a LEFT JOIN high_earners h ON h.acc = a.acc
                          WHERE 1" . perf_station_sql('a', $month) . "
                          ORDER BY COALESCE(h.commission, 0) DESC, a.name");
      $q->execute(array($month, $month));
      $all = $q->fetchAll();

      $own = branch_owner_map();
      $names = array();
      foreach (db()->query("SELECT username, name FROM users WHERE role = 'bdo'")->fetchAll() as $r) {
        $names[$r['username']] = $r['name'] !== '' ? $r['name'] : $r['username'];
      }
      $mine = array();
      if ($who !== '') {
        $bq = db()->prepare('SELECT branch FROM bdo_branches WHERE bdo = ? ORDER BY branch');
        $bq->execute(array($who));
        foreach ($bq->fetchAll() as $r) $mine[strtolower(trim((string)$r['branch']))] = $r['branch'];
      }

      /* the network is always every agent - it is the yardstick the officer's
       * own numbers are read against, so it never narrows with the scope */
      $net = array('agents' => 0, 'served' => 0, 'visited' => 0, 'active' => 0);
      $tot = array('agents' => 0, 'served' => 0, 'visited' => 0, 'active' => 0);
      $groups = array(); $rows = array(); $priority = 0;
      $branchesSeen = array(); $vacant = array();

      foreach ($all as $a) {
        $bk = strtolower(trim((string)$a['branch']));
        $srv = (int)$a['srv'] === 1; $vis = (int)$a['vis'] === 1;
        $act = strtoupper(trim((string)$a['act_current'])) === 'ACTIVE';
        $net['agents']++; if ($srv) $net['served']++; if ($vis) $net['visited']++; if ($act) $net['active']++;
        if ($bk !== '') { $branchesSeen[$bk] = $a['branch']; if (!isset($own[$bk])) $vacant[$bk] = true; }

        if ($who !== '') { if (!isset($mine[$bk])) continue; }

        $tot['agents']++; if ($srv) $tot['served']++; if ($vis) $tot['visited']++; if ($act) $tot['active']++;
        if (!$act && !$vis) $priority++;

        /* per-officer report groups by branch; the office copy groups by the
         * officer who holds it, with the unheld ones named plainly */
        if ($who !== '') {
          $gk = $bk !== '' ? $bk : '(no branch)';
          $gname = $bk !== '' ? $a['branch'] : 'NO BRANCH';
          $gsub = '';
        } elseif ($bk === '') {
          $gk = '~unallocated'; $gname = 'UNALLOCATED BRANCHES'; $gsub = '';
        } elseif (isset($own[$bk])) {
          $gk = $own[$bk]; $gname = strtoupper(isset($names[$gk]) ? $names[$gk] : $gk); $gsub = '';
        } else {
          $gk = '~unallocated'; $gname = 'UNALLOCATED BRANCHES'; $gsub = '';
        }
        if (!isset($groups[$gk])) {
          $groups[$gk] = array('key' => $gk, 'name' => $gname, 'sub' => $gsub, 'branches' => array(),
                               'agents' => 0, 'served' => 0, 'visited' => 0, 'active' => 0);
        }
        if ($bk !== '') $groups[$gk]['branches'][$bk] = $a['branch'];
        $groups[$gk]['agents']++;
        if ($srv) $groups[$gk]['served']++;
        if ($vis) $groups[$gk]['visited']++;
        if ($act) $groups[$gk]['active']++;

        $rows[] = array('acc' => $a['acc'], 'name' => $a['name'], 'phone' => (string)$a['phone'],
                        'branch' => $a['branch'],
                        'serving' => $srv ? 'SERVED' : 'NOT SERVED',
                        'visiting' => $vis ? 'YES' : 'NO',
                        'activeness' => $act ? 'ACTIVE' : 'INACTIVE');
      }

      $out = array();
      foreach ($groups as $g) {
        $g['sub'] = $g['sub'] !== '' ? $g['sub'] : implode(', ', array_values($g['branches']));
        unset($g['branches']);
        $g['notServed'] = $g['agents'] - $g['served'];
        $g['notVisited'] = $g['agents'] - $g['visited'];
        $g['inactive'] = $g['agents'] - $g['active'];
        $g['servedFrac'] = $g['agents'] ? $g['served'] / $g['agents'] : 0;
        $g['visitedFrac'] = $g['agents'] ? $g['visited'] / $g['agents'] : 0;
        $g['activeFrac'] = $g['agents'] ? $g['active'] / $g['agents'] : 0;
        $out[] = $g;
      }
      usort($out, function ($x, $y) { return $y['agents'] - $x['agents']; });

      $title = $who !== '' ? strtoupper(isset($names[$who]) ? $names[$who] : $who) : 'OVERALL';
      $sub = $who !== ''
        ? ('Branch: ' . (count($mine) ? implode(', ', array_values($mine)) : 'none assigned'))
        : 'All BDOs and branches';
      $held = array();
      foreach ($branchesSeen as $k => $v) if (isset($own[$k])) $held[$own[$k]] = true;

      respond(array(
        'month' => $month, 'scope' => $who !== '' ? 'bdo' : 'overall', 'bdo' => $who,
        'title' => $title, 'sub' => $sub,
        'generated' => date('j F Y'), 'monthName' => date('F', strtotime($month . '-01')),
        'totals' => array('agents' => $tot['agents'], 'served' => $tot['served'],
                          'visited' => $tot['visited'], 'active' => $tot['active'],
                          'notServed' => $tot['agents'] - $tot['served'],
                          'notVisited' => $tot['agents'] - $tot['visited'],
                          'inactive' => $tot['agents'] - $tot['active'],
                          'servedFrac' => $tot['agents'] ? $tot['served'] / $tot['agents'] : 0,
                          'visitedFrac' => $tot['agents'] ? $tot['visited'] / $tot['agents'] : 0,
                          'activeFrac' => $tot['agents'] ? $tot['active'] / $tot['agents'] : 0),
        'network' => array('agents' => $net['agents'],
                           'servedFrac' => $net['agents'] ? $net['served'] / $net['agents'] : 0,
                           'visitedFrac' => $net['agents'] ? $net['visited'] / $net['agents'] : 0,
                           'activeFrac' => $net['agents'] ? $net['active'] / $net['agents'] : 0),
        'branchCount' => count($branchesSeen), 'bdoCount' => count($held), 'vacantCount' => count($vacant),
        'groupLabel' => $who !== '' ? 'BY BRANCH' : 'BY BDO',
        'groups' => $out, 'priority' => $priority, 'rows' => $rows,
        'bdos' => $isMgr ? db()->query("SELECT username, name FROM users WHERE role = 'bdo' AND active = 1 ORDER BY name")->fetchAll() : array()
      ));
    }

    /*
     * THE BRANCH SCORECARD.
     *
     * Every officer is measured on his branches now, so this is the one page
     * the OM puts on the wall: each BDO against every agent in the branches he
     * holds - unique served, float, visits, transaction acceleration, and
     * activeness both ways (woken and lost) - plus every agent behind those
     * numbers, for the workbook that travels with the picture.
     *
     * Counted by BRANCH, whoever did the work: an agent in his branch the
     * partner served is served, and the scorecard is about what is left on his
     * streets. Float adds the officer's own typed daily reports, as his score
     * does, so the two never show different numbers.
     *
     * Activeness: woken is an agent with a wake credit this month (the file's
     * or an officer's) - the same thing his score counts; lost is an agent
     * ACTIVE at the start of the month (this month's base file, else last
     * month's status) and INACTIVE now.
     *
     * A claim under an open flag is not counted, as in his score. Stations no
     * longer worked (MANYARA) are not read at all. Branches nobody holds are
     * put together as UNALLOCATED BRANCHES.
     *
     * Each officer's weighted score comes from the same function his own
     * dashboard uses, so the wall and his phone always agree.
     */
    case 'branch_scorecard': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      rate_limit($u['username'], 'branch_scorecard', 20, 300);      /* whole-office scan */
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();

      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $r) {
        $names[$r['username']] = $r['name'] !== '' ? $r['name'] : $r['username'];
      }
      $own = branch_owner_map();

      /* every officer who holds a branch is on the card, even with no agents yet */
      $officers = array();
      foreach (db()->query('SELECT bdo, branch FROM bdo_branches ORDER BY branch')->fetchAll() as $r) {
        $b = $r['bdo'];
        if (!isset($officers[$b])) {
          $officers[$b] = array('bdo' => $b, 'name' => isset($names[$b]) ? $names[$b] : $b, 'branches' => array(),
                                'agents' => 0, 'served' => 0, 'visited' => 0, 'apk' => 0,
                                'floatFile' => 0,
                                'accelTarget' => 0, 'accelDone' => 0,
                                'woken' => 0, 'lost' => 0, 'activeNow' => 0, 'inactiveNow' => 0);
        }
        $officers[$b]['branches'][] = $r['branch'];
      }
      $blank = array('agents' => 0, 'served' => 0, 'visited' => 0, 'apk' => 0, 'floatFile' => 0,
                     'accelTarget' => 0, 'accelDone' => 0, 'woken' => 0, 'lost' => 0, 'activeNow' => 0, 'inactiveNow' => 0);
      $vacant = $blank; $vacantBranches = array();

      /* this month's marks per agent: kpi => the officer (or partners) credited */
      $marks = array();
      $kq = db()->prepare('SELECT agent_id, kpi, bdo FROM agent_month_kpi WHERE month = ?');
      $kq->execute(array($month));
      foreach ($kq->fetchAll() as $r) $marks[(int)$r['agent_id']][$r['kpi']] = $r['bdo'];
      /* a claim under an open flag does not count - his score leaves it out too */
      $flagged = array();
      $flq = db()->prepare('SELECT agent_id, kpi, bdo FROM flags WHERE month = ?');
      $flq->execute(array($month));
      foreach ($flq->fetchAll() as $r) $flagged[(int)$r['agent_id'] . '|' . $r['kpi'] . '|' . $r['bdo']] = true;

      /* float per agent from the month's current performance file - the one
       * file, so every total on the card adds up from the agent sheets */
      $float = array();
      $lu = latest_perf_upload($month);
      /* v2.3: the bank's CRDB daily file is the float, month to date, agent by agent */
      $crdbFloat = crdb_has_month($month);
      $crdbAsOf = '';
      if ($crdbFloat) {
        $fq = db()->prepare('SELECT a.id, SUM(s.m_value) f, MAX(s.as_of) d FROM crdb_served s JOIN agents a ON a.acc = s.acc
                             WHERE s.month = ? GROUP BY a.id');
        $fq->execute(array($month));
        foreach ($fq->fetchAll() as $r) { $float[(int)$r['id']] = (float)$r['f']; if ((string)$r['d'] > $crdbAsOf) $crdbAsOf = (string)$r['d']; }
      } elseif ($lu) {
        $fq = db()->prepare('SELECT agent_id, COALESCE(SUM(float_served),0) f FROM service_history WHERE upload_id = ? GROUP BY agent_id');
        $fq->execute(array((int)$lu['id']));
        foreach ($fq->fetchAll() as $r) $float[(int)$r['agent_id']] = (float)$r['f'];
      }
      /* ACTIVENESS THE BANK'S WAY (v1.94): the same file's previous-month and
       * this-month columns, agent by agent. Woken = not active then, active
       * now; lost = active then, not active now (blank counts as not active).
       * Net is then exactly "active now minus active then", the bank's figure.
       * A file uploaded before v34 kept no previous column - then the older
       * reading below is used until it is uploaded again. */
      $actF = array(); $actFromFile = false;
      if ($lu) {
        try {
          $aq2 = db()->prepare('SELECT agent_id, act_prev, act_cur FROM service_history WHERE upload_id = ? ORDER BY id');
          $aq2->execute(array((int)$lu['id']));
          foreach ($aq2->fetchAll() as $r) {
            $actF[(int)$r['agent_id']] = array((string)$r['act_prev'], (string)$r['act_cur']);
            if ($r['act_prev'] !== '' || $r['act_cur'] !== '') $actFromFile = true;
          }
        } catch (Exception $e) { /* v34 not applied yet */ }
      }

      $accel = accel_map($month, null);


      $who = function ($k) use ($names) {
        if ($k === 'partners') return 'PARTNER';
        if ($k === 'unassigned') return 'FILE (no BDO)';
        return isset($names[$k]) ? $names[$k] : $k;
      };

      $rows = array();
      $aq = db()->query('SELECT a.id, a.acc, a.name, a.phone, TRIM(a.branch) branch, a.physical_location, a.station,
                                a.act_current, a.act_prev, a.act_base, a.act_base_month
                         FROM agents a WHERE 1' . perf_station_sql('a', $month) . '
                         ORDER BY TRIM(a.branch), a.name');
      foreach ($aq->fetchAll() as $a) {
        $id = (int)$a['id'];
        $bk = strtolower(trim((string)$a['branch']));
        $owner = ($bk !== '' && isset($own[$bk])) ? $own[$bk] : '';
        if ($owner !== '' && !isset($officers[$owner])) $owner = '';
        if ($owner === '' && $bk !== '') $vacantBranches[$bk] = $a['branch'];

        $m = array(); $mFlag = array();
        foreach ((isset($marks[$id]) ? $marks[$id] : array()) as $kk => $by) {
          if (isset($flagged[$id . '|' . $kk . '|' . $by])) $mFlag[$kk] = $by; else $m[$kk] = $by;
        }
        if ($actFromFile) {
          /* the file's own two columns; an agent the file does not list moved nowhere */
          $start = isset($actF[$id]) ? $actF[$id][0] : '';
          $now = isset($actF[$id]) ? $actF[$id][1] : '';
          $change = !isset($actF[$id]) ? ''
                  : (($start !== 'ACTIVE' && $now === 'ACTIVE') ? 'WOKEN'
                  : (($start === 'ACTIVE' && $now !== 'ACTIVE') ? 'LOST' : ''));
        } else {
          $start = ((string)$a['act_base_month'] === $month && (string)$a['act_base'] !== '')
            ? strtoupper((string)$a['act_base']) : strtoupper((string)$a['act_prev']);
          $now = strtoupper((string)$a['act_current']);
          $change = isset($m['active']) ? 'WOKEN'
                  : (($start === 'ACTIVE' && $now === 'INACTIVE') ? 'LOST' : '');
        }
        $x = isset($accel[$id]) ? $accel[$id] : null;
        $f = isset($float[$id]) ? $float[$id] : 0;

        if ($owner !== '') $g = &$officers[$owner]; else $g = &$vacant;
        $g['agents']++;
        if (isset($m['served'])) $g['served']++;
        if (isset($m['visit'])) $g['visited']++;
        if (isset($m['apk'])) $g['apk']++;
        $g['floatFile'] += $f;
        if ($x) { $g['accelTarget']++; if ($x['done']) $g['accelDone']++; }
        if ($change === 'WOKEN') $g['woken']++;
        if ($change === 'LOST') $g['lost']++;
        if ($now === 'ACTIVE') $g['activeNow']++;
        if ($now === 'INACTIVE') $g['inactiveNow']++;
        unset($g);

        $rows[] = array('o' => $owner, 'acc' => $a['acc'], 'name' => $a['name'], 'phone' => (string)$a['phone'],
                        'branch' => (string)$a['branch'], 'loc' => (string)$a['physical_location'],
                        'srv' => isset($m['served']) ? $who($m['served']) : '',
                        /* claimed but under an open flag - shown, not counted */
                        'srvFlag' => isset($mFlag['served']) ? $who($mFlag['served']) : '',
                        'vis' => isset($m['visit']) ? 1 : 0, 'apk' => isset($m['apk']) ? 1 : 0,
                        'flt' => $f, 'a0' => $start, 'a1' => $now, 'chg' => $change,
                        'wt' => $x ? $x['target'] : null, 'wx' => $x ? $x['txn'] : null,
                        'wl' => $x ? $x['left'] : null);
      }

      /* EACH OFFICER'S WEIGHTED SCORE, BY THE OFFICE'S WEIGHTS.
       *
       * His own targets (counted off his branch list by the base file), but
       * every KPI weighed as the office monthly targets weigh it - the same
       * percentages the office itself is scored by, so one BDO's 80% and the
       * office's 80% mean the same mix. A KPI the office gives no weight does
       * not count; base growth is not an office KPI, so it is not in here. */
      $ow = office_weights($month, station_scope($u));
      $tq = db()->prepare('SELECT * FROM bdo_targets WHERE month = ?');
      $tq->execute(array($month));
      $tgts = array();
      foreach ($tq->fetchAll() as $r) $tgts[$r['bdo']] = $r;
      $out = array();
      $tot = $blank; $scoreSum = 0; $scoreN = 0;
      foreach ($officers as $o) {
        $o['float'] = $o['floatFile'];
        foreach ($blank as $k => $z) $tot[$k] += $o[$k];
        $o['score'] = null;
        if (isset($tgts[$o['bdo']])) {
          $sa = bdo_scored_actuals($month, $o['bdo']);
          $tw = $tgts[$o['bdo']];
          foreach (kpi_defs() as $col => $ak) $tw[$col . '_w'] = isset($ow['weights'][$col]) ? $ow['weights'][$col] : 0;
          $sc = user_specialty($o['bdo']) === 'activeness'
            ? bdo_score_specialist($sa, $tw) : bdo_score($sa, $tw);
          $o['score'] = $sc['score'];
          $o['scoreKpis'] = $sc['kpis'];
          if ($sc['score'] !== null) { $scoreSum += $sc['score']; $scoreN++; }
        }
        $out[] = $o;
      }
      $tot['float'] = $tot['floatFile'];
      /* the office line carries the average of the officers' scores */
      $tot['score'] = $scoreN ? (int)round($scoreSum / $scoreN) : null;
      $vacant['float'] = $vacant['floatFile'];
      $vacant['branches'] = array_values($vacantBranches);
      /* a league table: the best weighted score at the top, then the
       * best-covered branches - an officer with no weights set goes last */
      usort($out, function ($x, $y) {
        $sx = $x['score'] === null ? -1 : $x['score'];
        $sy = $y['score'] === null ? -1 : $y['score'];
        if ($sx !== $sy) return $sy > $sx ? 1 : -1;
        $px = $x['agents'] ? $x['served'] / $x['agents'] : 0;
        $py = $y['agents'] ? $y['served'] / $y['agents'] : 0;
        if ($px !== $py) return $py > $px ? 1 : -1;
        return strcmp($x['name'], $y['name']);
      });

      respond(array('month' => $month, 'monthName' => date('F Y', strtotime($month . '-01')),
                    'generated' => date('j M Y, H:i'), 'monthStatus' => month_status($month),
                    'officers' => $out, 'totals' => $tot, 'vacant' => $vacant, 'rows' => $rows,
                    /* the weights every score on the card was made with */
                    'weights' => $ow['weights'], 'weightsFrom' => $ow['from'],
                    /* which file the float column was read from */
                    'actFromFile' => $actFromFile,
                    'floatCrdb' => $crdbFloat ? ($crdbAsOf !== '' ? date('j M Y', strtotime($crdbAsOf)) : '-') : '',
                    'floatFrom' => $lu ? array('label' => (string)$lu['label'],
                                               'at' => date('j M Y', strtotime($lu['at'])),
                                               'final' => !empty($lu['final'])) : null));
    }

    /*
     * THE ACCELERATION RACE (v1.97) - the board on every dashboard.
     *
     * How many agents were ticked as finished today and this month, each
     * officer's count beside the total, what the file has confirmed, and the
     * agents themselves. Office-wide for everybody: the point is that every
     * officer sees where the others are.
     */
    case 'accel_race': {
      $u = require_auth();
      $month = open_month();
      $today = date('Y-m-d');
      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $r) {
        $names[$r['username']] = $r['name'] !== '' ? $r['name'] : $r['username'];
      }
      $own = branch_owner_map();
      $ex = perf_station_sql('a', $month);
      $blank = array('today' => 0, 'month' => 0, 'pending' => 0, 'confirmed' => 0, 'short' => 0, 'nofile' => 0,
                     'withTarget' => 0, 'achieved' => 0);
      $per = array();
      foreach (db()->query('SELECT DISTINCT bdo FROM bdo_branches')->fetchAll() as $r) $per[$r['bdo']] = $blank;

      /* what the file says: agents with a target, and how many reached it, by branch officer */
      $accel = accel_map($month, null);
      if (count($accel)) {
        foreach (db()->query('SELECT a.id, TRIM(a.branch) b FROM agents a WHERE 1' . $ex)->fetchAll() as $r) {
          $id = (int)$r['id'];
          if (!isset($accel[$id])) continue;
          $k = strtolower((string)$r['b']);
          $o = ($k !== '' && isset($own[$k])) ? $own[$k] : '~';
          if (!isset($per[$o])) $per[$o] = $blank;
          $per[$o]['withTarget']++;
          if ($accel[$id]['done']) $per[$o]['achieved']++;
        }
      }

      /* the ticks, newest first, counted to the officer who made them */
      $claims = array();
      try {
        $cq = db()->prepare("SELECT c.agent_id, c.bdo, c.at, c.status, c.target, c.txn, a.name, a.acc, a.phone, TRIM(a.branch) branch
                             FROM accel_claims c JOIN agents a ON a.id = c.agent_id
                             WHERE c.month = ?$ex ORDER BY c.at DESC LIMIT 1500");
        $cq->execute(array($month));
        foreach ($cq->fetchAll() as $c) {
          $b = (string)$c['bdo']; $st = (string)$c['status'];
          if (!isset($per[$b])) $per[$b] = $blank;
          $isToday = substr((string)$c['at'], 0, 10) === $today;
          $per[$b]['month']++;
          if ($isToday) $per[$b]['today']++;
          if (isset($per[$b][$st])) $per[$b][$st]++;
          $aid = (int)$c['agent_id'];
          /* a tick still waiting shows the latest file's reading; a checked one, what checked it */
          $x = ($st === 'pending' && isset($accel[$aid])) ? $accel[$aid] : null;
          $claims[] = array('agentId' => $aid, 'name' => $c['name'], 'acc' => $c['acc'], 'phone' => (string)$c['phone'],
                            'branch' => (string)$c['branch'],
                            'bdo' => $b, 'bdoName' => isset($names[$b]) ? $names[$b] : $b,
                            'at' => substr((string)$c['at'], 0, 16), 'today' => $isToday, 'status' => $st,
                            'target' => $x ? $x['target'] : (int)$c['target'], 'txn' => $x ? $x['txn'] : (int)$c['txn']);
        }
      } catch (Exception $e) { /* v36 not applied yet */ }

      $rows = array(); $tot = $blank;
      foreach ($per as $b => $p) {
        foreach ($blank as $k => $z) $tot[$k] += $p[$k];
        if ($b === '~' && !$p['withTarget'] && !$p['month']) continue;
        $p['bdo'] = $b;
        $p['name'] = $b === '~' ? 'Unallocated branches' : (isset($names[$b]) ? $names[$b] : $b);
        $rows[] = $p;
      }
      /* the race order: most ticked today, then this month, then what the file confirms */
      usort($rows, function ($x, $y) {
        if ($x['bdo'] === '~') return 1;
        if ($y['bdo'] === '~') return -1;
        if ($x['today'] !== $y['today']) return $y['today'] - $x['today'];
        if ($x['month'] !== $y['month']) return $y['month'] - $x['month'];
        if ($x['achieved'] !== $y['achieved']) return $y['achieved'] - $x['achieved'];
        return strcmp($x['name'], $y['name']);
      });
      respond(array('month' => $month, 'monthName' => date('F Y', strtotime($month . '-01')),
                    'open' => accel_claims_open(), 'today' => $today, 'me' => $u['username'],
                    'totals' => $tot, 'perBdo' => $rows, 'claims' => $claims));
    }

    /* An officer ticks one agent as having reached his withdraw target. */
    case 'accel_claim': {
      $u = require_auth();
      if (!can($u, 'mybase', 'e')) fail('No access', 403);
      if (!accel_claims_open()) fail('Ticking finished agents is closed - your OM opens it', 403);
      $month = open_month();
      if (month_status($month) !== 'OPEN') fail('Month is not open');
      $agentId = (int)bval('agentId');
      $aq = db()->prepare('SELECT id, name, branch, station FROM agents WHERE id = ?');
      $aq->execute(array($agentId));
      $ag = $aq->fetch();
      if (!$ag) fail('No such agent', 404);
      if (in_array(strtoupper(trim((string)$ag['station'])), perf_excluded_stations($month), true)) {
        fail('This agent is not in a station the office works', 400);
      }
      $me = $u['username'];
      /* an officer who holds branches ticks his own branch agents only */
      if (count(bdo_branch_list($me))) {
        $owner = branch_owner($ag['branch']);
        if ($owner !== $me) fail('He is not in your branches - ' . ($owner !== '' ? $owner : 'the officer of his branch') . ' ticks him', 403);
      }
      $ax = accel_map($month, array($agentId));
      if (!isset($ax[$agentId])) fail('This agent has no withdraw target this month', 400);
      if ($ax[$agentId]['done']) fail('The performance file already shows him finished', 409);
      $cq = db()->prepare('SELECT bdo, at, status FROM accel_claims WHERE month = ? AND agent_id = ?');
      $cq->execute(array($month, $agentId));
      $c = $cq->fetch();
      if ($c && in_array($c['status'], array('pending', 'confirmed'), true)) {
        fail('Already ticked by ' . $c['bdo'] . ' at ' . substr((string)$c['at'], 0, 16), 409);
      }
      if ($c) {
        /* the file said he was not there yet - he can be ticked again once he is */
        db()->prepare("UPDATE accel_claims SET bdo = ?, at = NOW(), status = 'pending', target = ?, txn = ?,
                         checked_upload = 0, checked_at = NULL WHERE month = ? AND agent_id = ?")
            ->execute(array($me, $ax[$agentId]['target'], $ax[$agentId]['txn'], $month, $agentId));
      } else {
        db()->prepare('INSERT INTO accel_claims (month, agent_id, bdo, target, txn) VALUES (?,?,?,?,?)')
            ->execute(array($month, $agentId, $me, $ax[$agentId]['target'], $ax[$agentId]['txn']));
      }
      audit($u['id'], 'accel_claim', $me . ' ticked agent=' . $agentId . ' ' . $month);
      respond(array('ok' => true));
    }

    /* Take a tick back: the officer his own while it waits for the file, the OM any. */
    case 'accel_unclaim': {
      $u = require_auth();
      $isMgr = is_manager($u);
      if (!$isMgr && !can($u, 'mybase', 'e')) fail('No access', 403);
      $month = open_month();
      $agentId = (int)bval('agentId');
      $cq = db()->prepare('SELECT bdo, status FROM accel_claims WHERE month = ? AND agent_id = ?');
      $cq->execute(array($month, $agentId));
      $c = $cq->fetch();
      if (!$c) fail('Nothing to remove', 404);
      if (!$isMgr) {
        if ($c['bdo'] !== $u['username']) fail('That tick is ' . $c['bdo'] . '\'s - only the OM can remove it', 403);
        if ($c['status'] !== 'pending') fail('The file has already checked this one - only the OM can remove it', 403);
      }
      db()->prepare('DELETE FROM accel_claims WHERE month = ? AND agent_id = ?')->execute(array($month, $agentId));
      audit($u['id'], 'accel_unclaim', $u['username'] . ' removed tick agent=' . $agentId . ' (was ' . $c['bdo'] . ')');
      respond(array('ok' => true));
    }

    /* The OM opens or closes the ticking. */
    case 'accel_claims_toggle': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      $open = (string)bval('open') === '1';
      setting_set('accel_claims_open', $open ? '1' : '0');
      audit($u['id'], 'accel_claims', $open ? 'ticking opened' : 'ticking closed');
      respond(array('ok' => true, 'open' => $open));
    }

    /*
     * FOLLOW-UP: THE TWO LISTS AN OFFICER WORKS FROM MID-MONTH.
     *
     *   lost   - agents in his branches the month's base file had ACTIVE and
     *            the latest status has INACTIVE. These are the ones slipping
     *            away this month; every one of them costs the office its net
     *            activeness, and a visit while it is fresh is what brings
     *            them back.
     *   accel  - agents in his branches with a Withdraw Target they have not
     *            reached yet, fewest transactions left first: the nearest
     *            finishes are the quickest wins.
     *
     * An officer sees his own branches and nobody else's. The OM picks one
     * officer, every officer, or the branches nobody holds. Stations no longer
     * worked are not read, as everywhere else.
     */
    case 'followup': {
      $u = require_auth();
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $isMgr = is_manager($u);
      $who = strtolower(trim((string)($_GET['bdo'] ?? '')));
      if (!$isMgr) {
        if (!can($u, 'mybase', 'v')) fail('No access', 403);
        $who = $u['username'];
      }

      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $r) {
        $names[$r['username']] = $r['name'] !== '' ? $r['name'] : $r['username'];
      }
      $own = branch_owner_map();
      $ex = perf_station_sql('a', $month);
      $cols = 'a.id, a.acc, a.name, a.phone, TRIM(a.branch) branch, a.physical_location, a.act_current, a.act_base, a.act_base_month';
      if ($who !== '' && $who !== '~unallocated') {
        $q = db()->prepare("SELECT $cols FROM agents a JOIN bdo_branches bb ON bb.branch = a.branch AND bb.bdo = ?
                            WHERE 1$ex ORDER BY a.name");
        $q->execute(array($who));
      } else {
        $q = db()->prepare("SELECT $cols FROM agents a WHERE 1$ex ORDER BY a.name");
        $q->execute();
      }
      $agents = array();
      foreach ($q->fetchAll() as $a) {
        $bk = strtolower(trim((string)$a['branch']));
        $owner = ($bk !== '' && isset($own[$bk])) ? $own[$bk] : '';
        if ($who === '~unallocated' && $owner !== '') continue;
        $a['owner'] = $owner;
        $agents[(int)$a['id']] = $a;
      }

      /* this month's work on them, so a visit already made is visible */
      $marks = array();
      $kq = db()->prepare("SELECT agent_id, kpi FROM agent_month_kpi WHERE month = ? AND kpi IN ('served','visit')");
      $kq->execute(array($month));
      foreach ($kq->fetchAll() as $r) $marks[(int)$r['agent_id']][$r['kpi']] = true;
      $wr = array();
      foreach (db()->query('SELECT agent_id FROM wont_return')->fetchAll() as $r) $wr[(int)$r['agent_id']] = true;

      $ownerName = function ($o) use ($names) {
        return $o === '' ? 'Unallocated' : (isset($names[$o]) ? $names[$o] : $o);
      };
      $row = function ($a) use ($marks, $wr, $ownerName) {
        $id = (int)$a['id'];
        return array('id' => $id, 'acc' => $a['acc'], 'name' => $a['name'], 'phone' => (string)$a['phone'],
                     'branch' => (string)$a['branch'], 'loc' => (string)$a['physical_location'],
                     'bdo' => $a['owner'], 'bdoName' => $ownerName($a['owner']),
                     'band' => he_band($a['acc']),
                     'served' => isset($marks[$id]['served']), 'visited' => isset($marks[$id]['visit']),
                     'wontReturn' => isset($wr[$id]));
      };

      /* ACTIVE in the base file, INACTIVE now */
      $baseLoaded = false; $lost = array();
      foreach ($agents as $a) {
        if ((string)$a['act_base_month'] !== $month || (string)$a['act_base'] === '') continue;
        $baseLoaded = true;
        if (strtoupper((string)$a['act_base']) === 'ACTIVE' && strtoupper((string)$a['act_current']) === 'INACTIVE') {
          $lost[] = $row($a);
        }
      }
      /* the money first, then by name - he works down the list */
      $bandOrder = array('A' => 0, 'B' => 1, 'C' => 2, 'D' => 3, 'E' => 4, 'F' => 5);
      usort($lost, function ($x, $y) use ($bandOrder) {
        if ($bandOrder[$x['band']] !== $bandOrder[$y['band']]) return $bandOrder[$x['band']] - $bandOrder[$y['band']];
        return strcmp($x['name'], $y['name']);
      });

      /* short of the Withdraw Target, fewest left first */
      $accelAll = accel_map($month, ($who !== '' && $who !== '~unallocated') ? array_keys($agents) : null);
      $fuClaims = accel_claim_map($month, array_keys($accelAll));
      $accel = array(); $accelTotal = 0; $accelDone = 0;
      foreach ($accelAll as $id => $x) {
        if (!isset($agents[$id])) continue;
        $accelTotal++;
        if ($x['done']) { $accelDone++; continue; }
        $r = $row($agents[$id]);
        $r['target'] = $x['target']; $r['txn'] = $x['txn']; $r['left'] = $x['left']; $r['source'] = $x['source'];
        $r['claim'] = isset($fuClaims[$id]) ? $fuClaims[$id] : null;
        $accel[] = $r;
      }
      usort($accel, function ($x, $y) {
        if ($x['left'] !== $y['left']) return $x['left'] - $y['left'];
        return strcmp($x['name'], $y['name']);
      });

      $perfQ = db()->prepare("SELECT 1 FROM service_history WHERE month = ? AND source <> 'bdo' LIMIT 1");
      $perfQ->execute(array($month));

      $out = array('month' => $month, 'monthName' => date('F Y', strtotime($month . '-01')),
                   'generated' => date('j M Y, H:i'),
                   'bdo' => $who, 'name' => $who === '' ? 'All BDOs' : ($who === '~unallocated' ? 'Unallocated branches' : $ownerName($who)),
                   'branches' => ($who !== '' && $who !== '~unallocated') ? bdo_branch_list($who) : array(),
                   'agents' => count($agents),
                   'baseLoaded' => $baseLoaded, 'perfLoaded' => (bool)$perfQ->fetch(),
                   'lost' => $lost, 'accel' => $accel, 'accelTotal' => $accelTotal, 'accelDone' => $accelDone,
                   'accelClaimsOpen' => accel_claims_open());
      if ($isMgr) {
        $out['bdos'] = array();
        foreach (db()->query('SELECT DISTINCT bdo FROM bdo_branches')->fetchAll() as $r) {
          $out['bdos'][] = array('bdo' => $r['bdo'], 'name' => $ownerName($r['bdo']));
        }
        usort($out['bdos'], function ($x, $y) { return strcmp($x['name'], $y['name']); });
      }
      respond($out);
    }

    case 'base_diagnosis': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $prev = prev_month($month);
      $one = function ($sql, $args = array()) {
        $q = db()->prepare($sql); $q->execute($args); $r = $q->fetch();
        return $r ? (int)$r['c'] : 0;
      };
      $agentsTotal = $one('SELECT COUNT(*) c FROM agents');
      $noLocation  = $one("SELECT COUNT(*) c FROM agents WHERE TRIM(physical_location) = ''");
      $wontReturn  = $one('SELECT COUNT(*) c FROM wont_return');
      $inBase      = $one("SELECT COUNT(*) c FROM base WHERE month = ? AND bdo NOT IN ('partners','unassigned')", array($month));
      $inBasePrev  = $one("SELECT COUNT(*) c FROM base WHERE month = ? AND bdo NOT IN ('partners','unassigned')", array($prev));
      /* agents this month's FILES put a real officer against - if this is low,
       * the Assigned BDO column is empty and no portfolio can be handed out */
      $fileNamed   = $one("SELECT COUNT(DISTINCT agent_id) c FROM service_history
                           WHERE month = ? AND source <> 'bdo' AND bdo NOT IN ('partners','unassigned')", array($month));
      $fileRows    = $one("SELECT COUNT(DISTINCT agent_id) c FROM service_history WHERE month = ? AND source <> 'bdo'", array($month));
      $neverOwned  = $one('SELECT COUNT(*) c FROM agents a
                           WHERE NOT EXISTS (SELECT 1 FROM base b WHERE b.agent_id = a.id)');
      $lost        = $one("SELECT COUNT(*) c FROM base b
                           WHERE b.month = ? AND b.bdo NOT IN ('partners','unassigned')
                             AND NOT EXISTS (SELECT 1 FROM base n WHERE n.month = ? AND n.agent_id = b.agent_id)",
                          array($prev, $month));
      $carry = $one('SELECT COUNT(*) c FROM app_settings WHERE name = ?', array('basecarry_' . $month));
      $join  = $one('SELECT COUNT(*) c FROM app_settings WHERE name = ?', array('basejoin_' . $month));
      $per = db()->prepare("SELECT b.bdo, COUNT(*) n FROM base b
                            WHERE b.month = ? AND b.bdo NOT IN ('partners','unassigned')
                            GROUP BY b.bdo ORDER BY n DESC");
      $per->execute(array($month));
      respond(array('month' => $month, 'prev' => $prev,
                    'agentsTotal' => $agentsTotal, 'noLocation' => $noLocation, 'wontReturn' => $wontReturn,
                    'inBase' => $inBase, 'inBasePrev' => $inBasePrev, 'lostSincePrev' => $lost,
                    'neverOwned' => $neverOwned, 'fileNamed' => $fileNamed, 'fileRows' => $fileRows,
                    'carryRan' => $carry > 0, 'joinRan' => $join > 0,
                    'perBdo' => $per->fetchAll()));
    }

    case 'he_report': {
      $u = require_auth(); require_officer_view($u);
      rate_limit($u['username'], 'he_report', 40, 300);      /* whole-team scan */
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $only = strtolower(trim((string)($_GET['bdo'] ?? '')));
      $station = isset($_GET['station']) ? strtoupper(trim((string)$_GET['station'])) : station_scope($u);
      $stF = $station !== '' ? ' AND a.station = ?' : perf_station_sql('a', $month);
      $stV = $station !== '' ? array($station) : array();

      $names = array();
      foreach (db()->query("SELECT username, name FROM users WHERE role = 'bdo' AND active = 1")->fetchAll() as $r)
        $names[$r['username']] = $r['name'] !== '' ? $r['name'] : $r['username'];

      $sql = "SELECT b.bdo, a.acc, a.name, a.phone, a.branch, a.physical_location, a.station, a.act_current,
                     k.at served_at, (k.agent_id IS NOT NULL) srv
              FROM base b
              JOIN agents a ON a.id = b.agent_id
              LEFT JOIN agent_month_kpi k
                     ON k.month = b.month AND k.agent_id = b.agent_id AND k.kpi = 'served'
              WHERE b.month = ? AND b.bdo NOT IN ('partners','unassigned')" . $stF;
      $vals = array_merge(array($month), $stV);
      if ($only !== '') { $sql .= ' AND b.bdo = ?'; $vals[] = $only; }
      $sql .= ' ORDER BY a.name';
      $q = db()->prepare($sql);
      $q->execute($vals);

      $bandMap = he_band_map();
      $order = array('A' => 0, 'B' => 1, 'C' => 2, 'D' => 3, 'E' => 4);
      $per = array();
      foreach ($q->fetchAll() as $r) {
        /* F means he is not on the high-earner list - this report is only about
         * the ones that carry money */
        if (!isset($bandMap[$r['acc']])) continue;
        $b = $r['bdo'];
        if (!isset($per[$b])) $per[$b] = array('bdo' => $b, 'name' => isset($names[$b]) ? $names[$b] : $b,
                                               'served' => array(), 'notServed' => array());
        $row = array('band' => $bandMap[$r['acc']], 'acc' => $r['acc'], 'name' => $r['name'],
                     'phone' => $r['phone'], 'branch' => $r['branch'],
                     'location' => $r['physical_location'], 'station' => $r['station'],
                     'active' => $r['act_current'],
                     'servedAt' => $r['served_at'] ? substr($r['served_at'], 0, 16) : '');
        $per[$b][(int)$r['srv'] === 1 ? 'served' : 'notServed'][] = $row;
      }
      $sorter = function ($x, $y) use ($order) {
        if ($order[$x['band']] !== $order[$y['band']]) return $order[$x['band']] - $order[$y['band']];
        return strcmp($x['name'], $y['name']);
      };
      $out = array();
      foreach ($per as $b => $p) {
        usort($p['served'], $sorter);
        usort($p['notServed'], $sorter);
        $p['servedCount'] = count($p['served']);
        $p['leftCount'] = count($p['notServed']);
        $p['total'] = $p['servedCount'] + $p['leftCount'];
        $out[] = $p;
      }
      /* the officer with the most money still untouched leads the document */
      usort($out, function ($x, $y) { return $y['leftCount'] - $x['leftCount']; });

      $tot = array('served' => 0, 'left' => 0, 'total' => 0);
      foreach ($out as $p) { $tot['served'] += $p['servedCount']; $tot['left'] += $p['leftCount']; $tot['total'] += $p['total']; }

      respond(array('month' => $month, 'station' => $station, 'bdo' => $only,
                    'officers' => $out, 'totals' => $tot,
                    'generatedAt' => date('Y-m-d H:i')));
    }

    case 'combined_performance': {
      $u = require_auth();
      if (!is_manager($u)) fail('Management access only', 403);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $station = strtoupper(trim((string)($_GET['station'] ?? '')));

      $stFilter = $station !== '' ? ' AND a.station = ?' : perf_station_sql('a', $month);
      $stVals = $station !== '' ? array($station) : array();

      /* per KPI: how many credits came from the file vs from the field */
      $kq = db()->prepare("SELECT k.kpi, k.source, COUNT(*) n
                           FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                           WHERE k.month = ?" . $stFilter . "
                           GROUP BY k.kpi, k.source");
      $kq->execute(array_merge(array($month), $stVals));
      $per = array();
      foreach (array('served', 'visit', 'apk', 'active') as $kk) $per[$kk] = array('file' => 0, 'live' => 0, 'total' => 0);
      foreach ($kq->fetchAll() as $r) {
        if (!isset($per[$r['kpi']])) continue;
        $per[$r['kpi']][$r['source'] === 'bdo' ? 'live' : 'file'] += (int)$r['n'];
      }
      foreach ($per as $kk => $v) $per[$kk]['total'] = $v['file'] + $v['live'];

      /* float: the file's served float plus what BDOs typed in daily reports */
      $fq = db()->prepare("SELECT COALESCE(SUM(s.float_served),0) f FROM service_history s JOIN agents a ON a.id = s.agent_id
                           WHERE s.month = ? AND s.source <> 'bdo'" . $stFilter);
      $fq->execute(array_merge(array($month), $stVals));
      $floatFile = (float)$fq->fetch()['f'];
      $floatLive = 0.0;
      if ($station === '') {   /* typed reports carry no agent, so no station */
        $dq = db()->prepare('SELECT COALESCE(SUM(float_served),0) f FROM daily_reports WHERE month = ?');
        $dq->execute(array($month));
        $floatLive = (float)$dq->fetch()['f'];
      }

      /* targets for this station (falls back to the office row - same rule the
       * dashboard uses, so the two screens never disagree) */
      $oa = office_attainment($month, $station);
      $tgt = $oa['attainment'];

      /* ALL SIX weighted office KPIs in one table, so the weighted average
       * underneath is legible: the reader can see every KPI that carries a
       * weight and how each one contributed. Serving/visits/APK/activeness and
       * float have a file half and a field half; withdraw volume exists only in
       * the file (no BDO taps a withdraw), so its field half is always 0. */
      /*
       * ACTIVENESS IS A NET, NOT A TALLY. Waking agents is only half of it: the
       * same month also puts agents to sleep, and a month that woke 5 while
       * losing 8 went BACKWARDS. So activeness = waked - slept, and when that
       * deviation is negative the KPI scores negative and DRAGS THE WEIGHTED
       * AVERAGE DOWN rather than being floored at zero - a real loss must cost
       * the office score, not merely fail to add to it.
       *
       * "Slept" is read from the agents' own transition snapshot (ACTIVE last
       * month, INACTIVE now) rather than the upload blob, so it respects the
       * rule that an agent a BDO woke stays awake.
       */
      $slq = db()->prepare("SELECT COUNT(*) c FROM agents a
                            WHERE a.act_month = ? AND a.act_current = 'INACTIVE'
                              AND a.act_prev = 'ACTIVE'" . $stFilter);
      $slq->execute(array_merge(array($month), $stVals));
      $slept = (int)$slq->fetch()['c'];

      $tMap = array('serving' => 'served', 'visits' => 'visit', 'apk' => 'apk', 'activeness' => 'active');
      $rows = array();
      foreach (office_kpi_defs() as $col => $ak) {
        $target = isset($tgt[$col]) ? (float)$tgt[$col]['target'] : 0;
        $weight = isset($tgt[$col]) ? (int)$tgt[$col]['weight'] : 0;
        $lost = 0;
        if (isset($tMap[$col])) {
          $file = (float)$per[$tMap[$col]]['file'];
          $live = (float)$per[$tMap[$col]]['live'];
          if ($col === 'activeness') $lost = $slept;
        } elseif ($col === 'float') {
          $file = $floatFile; $live = $floatLive;
        } else {                       /* withdraw: file only */
          $file = isset($tgt[$col]) ? (float)$tgt[$col]['actual'] : 0; $live = 0;
        }
        $total = $file + $live - $lost;   /* $lost is 0 for every KPI but activeness */
        $rows[$col] = array(
          'key' => $col, 'file' => $file, 'live' => $live, 'lost' => $lost, 'total' => $total,
          'target' => $target, 'weight' => $weight,
          /* Capped at 100 above, exactly like office_attainment, so the two
           * screens cannot report different achievements. NOT floored below:
           * a negative deviation has to be able to pull the average down. */
          'pct'     => $target > 0 ? min(100, (int)round($total / $target * 100)) : null,
          'filePct' => $target > 0 ? min(100, (int)round(($file - $lost) / $target * 100)) : null,
        );
      }

      /* THE WEIGHTED AVERAGE for this station - one headline number built from
       * the COMBINED figures, next to the file-only one the dashboard shows, so
       * the OM sees what the field work is worth in the score. Same rule as
       * office_attainment: weights renormalise over the KPIs that actually have
       * a target, and with no weights at all it degrades to a plain average. */
      $wsum = 0; $wacc = 0; $wFileAcc = 0; $sum = 0; $sumFile = 0; $nn = 0;
      foreach ($rows as $r2) {
        if ($r2['pct'] === null) continue;
        $sum += $r2['pct']; $sumFile += $r2['filePct']; $nn++;
        if ($r2['weight'] > 0) { $wacc += $r2['pct'] * $r2['weight']; $wFileAcc += $r2['filePct'] * $r2['weight']; $wsum += $r2['weight']; }
      }
      $achievement     = $wsum > 0 ? (int)round($wacc / $wsum)     : ($nn ? (int)round($sum / $nn) : null);
      $achievementFile = $wsum > 0 ? (int)round($wFileAcc / $wsum) : ($nn ? (int)round($sumFile / $nn) : null);

      /* per BDO: his file credits, his field credits, and the honest sum */
      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $n) $names[$n['username']] = $n['name'];
      $bq = db()->prepare("SELECT k.bdo, k.source, k.kpi, COUNT(*) n
                           FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                           WHERE k.month = ?" . $stFilter . "
                           GROUP BY k.bdo, k.source, k.kpi");
      $bq->execute(array_merge(array($month), $stVals));
      $byBdo = array();
      foreach ($bq->fetchAll() as $r) {
        $b = $r['bdo'];
        if (!isset($byBdo[$b])) $byBdo[$b] = array('bdo' => $b, 'name' => isset($names[$b]) ? $names[$b] : $b,
          'file' => 0, 'live' => 0, 'total' => 0,
          'served' => 0, 'visit' => 0, 'apk' => 0, 'active' => 0);
        $n = (int)$r['n'];
        $byBdo[$b][$r['source'] === 'bdo' ? 'live' : 'file'] += $n;
        $byBdo[$b]['total'] += $n;
        if (isset($byBdo[$b][$r['kpi']])) $byBdo[$b][$r['kpi']] += $n;
      }
      $byBdo = array_values($byBdo);
      usort($byBdo, function ($x, $y) { return $y['total'] - $x['total']; });

      /* RECRUITMENT: the app's pipeline plus the files the OM knows went to the
       * bank outside it. Kept as separate columns - one is evidence, the other
       * is the OM's own count - and summed only in the 'total' column. */
      $rq = db()->prepare('SELECT bdo, COUNT(*) n, SUM(agent_id > 0) became
                           FROM recruits WHERE submitted_at LIKE ? GROUP BY bdo');
      $rq->execute(array($month . '%'));
      $rec = array();
      foreach ($rq->fetchAll() as $r) {
        $rec[$r['bdo']] = array('bdo' => $r['bdo'], 'name' => isset($names[$r['bdo']]) ? $names[$r['bdo']] : $r['bdo'],
          'pipeline' => (int)$r['n'], 'became' => (int)$r['became'], 'bank' => 0, 'note' => '', 'total' => (int)$r['n']);
      }
      $mq = db()->prepare('SELECT bdo, submitted, note FROM bank_recruits WHERE month = ?');
      $mq->execute(array($month));
      foreach ($mq->fetchAll() as $r) {
        $b = $r['bdo'];
        if (!isset($rec[$b])) $rec[$b] = array('bdo' => $b, 'name' => isset($names[$b]) ? $names[$b] : $b,
          'pipeline' => 0, 'became' => 0, 'bank' => 0, 'note' => '', 'total' => 0);
        $rec[$b]['bank'] = (int)$r['submitted'];
        $rec[$b]['note'] = $r['note'];
        $rec[$b]['total'] = $rec[$b]['pipeline'] + (int)$r['submitted'];
      }
      $rec = array_values($rec);
      usort($rec, function ($x, $y) { return $y['total'] - $x['total']; });
      $recTotals = array('pipeline' => 0, 'became' => 0, 'bank' => 0, 'total' => 0);
      foreach ($rec as $r) foreach ($recTotals as $k2 => $v2) $recTotals[$k2] += $r[$k2];

      /*
       * BASE COVERAGE: how far each BDO is through HIS OWN round.
       *
       * "He served 40 agents" means nothing on its own - 40 out of 45 is a month
       * nearly finished, 40 out of 400 is barely started. This pairs the size of
       * the round he was given with how much of it he has actually served, so
       * the OM can see who is running out of work and who is falling behind.
       */
      $bq2 = db()->prepare("SELECT b.bdo, COUNT(DISTINCT b.agent_id) n
                            FROM base b JOIN agents a ON a.id = b.agent_id
                            WHERE b.month = ?" . $stFilter . "
                              AND b.bdo NOT IN ('partners','unassigned')
                            GROUP BY b.bdo");
      $bq2->execute(array_merge(array($month), $stVals));
      $cover = array();
      foreach ($bq2->fetchAll() as $r) {
        $cover[$r['bdo']] = array('bdo' => $r['bdo'], 'name' => isset($names[$r['bdo']]) ? $names[$r['bdo']] : $r['bdo'],
                                  'base' => (int)$r['n'], 'served' => 0);
      }
      $sq2 = db()->prepare("SELECT k.bdo, COUNT(DISTINCT k.agent_id) n
                            FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                            JOIN base b ON b.month = k.month AND b.bdo = k.bdo AND b.agent_id = k.agent_id
                            WHERE k.month = ? AND k.kpi = 'served'
                              AND k.bdo NOT IN ('partners','unassigned')" . $stFilter . "
                            GROUP BY k.bdo");
      $sq2->execute(array_merge(array($month), $stVals));
      foreach ($sq2->fetchAll() as $r) {
        if (!isset($cover[$r['bdo']])) continue;
        $cover[$r['bdo']]['served'] = (int)$r['n'];
      }
      foreach ($cover as $b => $c) {
        $cover[$b]['left'] = max(0, $c['base'] - $c['served']);
        $cover[$b]['pct'] = $c['base'] > 0 ? (int)round($c['served'] / $c['base'] * 100) : null;
      }
      $cover = array_values($cover);
      usort($cover, function ($x, $y) { return ((int)$y['pct']) - ((int)$x['pct']); });

      /* every BDO, so the OM can type a bank count against someone with no rows yet */
      $allBdos = array();
      foreach (db()->query("SELECT username, name FROM users WHERE role = 'bdo' AND active = 1 ORDER BY name")->fetchAll() as $r)
        $allBdos[] = array('username' => $r['username'], 'name' => $r['name']);

      /* Stations to offer. NOT just the ones in this month's uploaded snapshot -
       * before the first file of the month there would be none at all and the
       * OM could not scope the window, even though he has per-station targets
       * typed and BDOs already working. Union of: the snapshot, the regions the
       * agents live in, the months' target rows, and the home station. */
      $snapStations = json_decode(setting_get('month_stats_' . $month, '{}'), true);
      $stSet = array();
      if (isset($snapStations['_stations']) && is_array($snapStations['_stations'])) {
        foreach (array_keys($snapStations['_stations']) as $s) $stSet[strtoupper($s)] = true;
      }
      foreach (db()->query('SELECT DISTINCT station FROM agents WHERE station <> ""')->fetchAll() as $r) $stSet[strtoupper(trim($r['station']))] = true;
      $tq3 = db()->prepare('SELECT DISTINCT station FROM targets WHERE month = ? AND station <> ""');
      $tq3->execute(array($month));
      foreach ($tq3->fetchAll() as $r) $stSet[strtoupper($r['station'])] = true;
      $stSet[strtoupper(setting_get('home_station', 'ARUSHA'))] = true;
      unset($stSet['']);
      $stations = perf_stations_filter(array_keys($stSet), $month);
      sort($stations);

      respond(array('month' => $month, 'station' => $station, 'stations' => $stations,
                    'rows' => array_values($rows), 'targetsFrom' => $oa['targetsFrom'],
                    'achievement' => $achievement, 'achievementFile' => $achievementFile,
                    /* EXACTLY the number the dashboard prints for this station -
                     * taken from office_attainment itself rather than
                     * recomputed, so the two screens can never drift apart.
                     * achievementFile above is a different thing: the file's
                     * SHARE of the combined credits, which is what the per-row
                     * "file alone" column means. */
                    'officeAchievement' => $oa['achievement'],
                    'fromUpload' => $oa['fromUpload'],
                    'slept' => $slept,
                    'weighted' => $wsum > 0, 'weightTotal' => $wsum,
                    'byBdo' => $byBdo, 'coverage' => $cover,
                    'recruits' => $rec, 'recruitTotals' => $recTotals, 'bdos' => $allBdos));
    }

    /*
     * WHERE IS EVERY BDO'S WORK FILED? The answer to "he served agents but the
     * app shows zero". Shows what each BDO holds in the open month, what he
     * holds in neighbouring months, and any row whose own timestamp disagrees
     * with the month it is filed under - the signature of work recorded before
     * the month rolled over.
     */
    case 'filing_check': {
      $u = require_auth(); require_manager($u);
      $month = open_month();

      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $n) $names[$n['username']] = $n['name'];

      /* served credits per BDO, per month, for the last few months */
      $q = db()->prepare("SELECT bdo, month, COUNT(*) n FROM agent_month_kpi
                          WHERE source = 'bdo' AND kpi = 'served' AND month >= ?
                          GROUP BY bdo, month ORDER BY bdo, month");
      $q->execute(array(date('Y-m', strtotime('-3 months'))));
      $perBdo = array();
      foreach ($q->fetchAll() as $r) {
        $b = $r['bdo'];
        if (!isset($perBdo[$b])) $perBdo[$b] = array('bdo' => $b, 'name' => isset($names[$b]) ? $names[$b] : $b, 'months' => array(), 'thisMonth' => 0);
        $perBdo[$b]['months'][$r['month']] = (int)$r['n'];
        if ($r['month'] === $month) $perBdo[$b]['thisMonth'] = (int)$r['n'];
      }

      /* rows whose timestamp says one month and whose month column says another */
      $mis = db()->query("SELECT COUNT(*) c FROM agent_month_kpi
                          WHERE source = 'bdo' AND at IS NOT NULL
                            AND month <> DATE_FORMAT(at, '%Y-%m')")->fetch();
      $misBy = db()->query("SELECT bdo, month, DATE_FORMAT(at, '%Y-%m') AS real_month, COUNT(*) n
                            FROM agent_month_kpi
                            WHERE source = 'bdo' AND at IS NOT NULL
                              AND month <> DATE_FORMAT(at, '%Y-%m')
                            GROUP BY bdo, month, real_month ORDER BY n DESC LIMIT 20")->fetchAll();

      respond(array('month' => $month, 'perBdo' => array_values($perBdo),
                    'misfiled' => (int)$mis['c'], 'misfiledBy' => $misBy,
                    'lastRepair' => setting_get('lastrepair_note', '')));
    }

    /*
     * THE OM CLEARS THE FLAGS AND THE BDO'S WORD STANDS.
     *
     * Clearing is the OM ruling in the BDO's favour: the mark stays, the agent
     * keeps the status the BDO gave him, and the accusation comes off the board.
     * It is NOT forgotten - every cleared flag is copied to flags_cleared with
     * who cleared it and when, so a BDO whose flags are wiped every single month
     * is visible instead of invisible, and the next upload can say "cleared 3
     * times before" when it raises the same claim again.
     */
    case 'flags_clear': {
      $u = require_auth(); require_manager($u);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)bval('month')) ? bval('month') : open_month();
      $only = strtolower(trim((string)bval('bdo')));   /* optional: one BDO only */
      $sql = 'SELECT month, agent_id, bdo, kpi, detail FROM flags WHERE month = ?';
      $vals = array($month);
      if ($only !== '') { $sql .= ' AND bdo = ?'; $vals[] = $only; }
      $q = db()->prepare($sql); $q->execute($vals);
      $rows = $q->fetchAll();
      if (!$rows) fail('There are no flags to clear for ' . $month);

      $keep = db()->prepare('INSERT INTO flags_cleared (month, agent_id, bdo, kpi, detail, cleared_by)
                             VALUES (?,?,?,?,?,?)');
      foreach ($rows as $r) {
        $keep->execute(array($r['month'], (int)$r['agent_id'], $r['bdo'], $r['kpi'],
                             mb_substr((string)$r['detail'], 0, 255), $u['username']));
      }
      $del = db()->prepare($only !== ''
        ? 'DELETE FROM flags WHERE month = ? AND bdo = ?'
        : 'DELETE FROM flags WHERE month = ?');
      $del->execute($vals);
      audit($u['id'], 'flags_clear', $month . ($only !== '' ? ' ' . $only : ' ALL') . ' - ' . count($rows) . ' cleared');
      respond(array('ok' => true, 'cleared' => count($rows), 'month' => $month, 'bdo' => $only));
    }

    /* Re-file BDO work by its own timestamp, on demand. */
    case 'filing_repair': {
      $u = require_auth(); require_manager($u);
      $cur = open_month();
      db()->prepare('DELETE FROM app_settings WHERE name = ?')->execute(array('repairmarks_' . $cur));
      repair_misfiled_marks($cur);
      audit($u['id'], 'filing_repair', 'manual re-file for ' . $cur);
      respond(array('ok' => true, 'note' => setting_get('lastrepair_note', '')));
    }

    /* OM types how many recruit files really reached the bank this month. */
    case 'bank_recruits_save': {
      $u = require_auth(); require_manager($u);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)bval('month')) ? bval('month') : open_month();
      $bdo = strtolower(trim((string)bval('bdo')));
      if ($bdo === '') fail('Choose the BDO');
      $n = (int)num(bval('submitted'));
      if ($n < 0 || $n > 100000) fail('Enter a number between 0 and 100000');
      $note = mb_substr(trim((string)bval('note')), 0, 255);
      db()->prepare('INSERT INTO bank_recruits (month, bdo, submitted, note, by_user) VALUES (?,?,?,?,?)
                     ON DUPLICATE KEY UPDATE submitted = VALUES(submitted), note = VALUES(note),
                       by_user = VALUES(by_user), at = NOW()')
          ->execute(array($month, $bdo, $n, $note, $u['username']));
      audit($u['id'], 'bank_recruits_save', $month . ' ' . $bdo . ' = ' . $n);
      respond(array('ok' => true, 'month' => $month, 'bdo' => $bdo, 'submitted' => $n));
    }

    case 'flags_get': {
      $u = require_auth();
      /* flags detail is management-only: it names other BDOs and their misses */
      if (!is_manager($u)) fail('Management access only', 403);
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      $st = db()->prepare('SELECT f.bdo, COUNT(*) n FROM flags f WHERE f.month = ? GROUP BY f.bdo ORDER BY n DESC');
      $st->execute(array($month));
      $rank = $st->fetchAll();
      /* NOT_MATCHED rows: BDO claim vs uploaded file said NOT_SERVED. */
      /* k.at is the moment the BDO actually tapped the KPI in the field - that,
       * not the upload time, is what "When?" must show. */
      $det = db()->prepare("SELECT f.id, f.bdo, f.kpi, f.detail, f.at, f.bdo_response, f.bdo_note, f.responded_at,
                                   k.at AS kpi_at, a.name agent_name, a.acc, a.branch, a.station,
                                   /* how often this exact claim has been cleared before - a
                                      flag forgiven every month is a pattern, not an accident */
                                   (SELECT COUNT(*) FROM flags_cleared c
                                    WHERE c.agent_id = f.agent_id AND c.bdo = f.bdo AND c.kpi = f.kpi) AS cleared_before
                            FROM flags f LEFT JOIN agents a ON a.id = f.agent_id
                            LEFT JOIN agent_month_kpi k
                              ON k.month = f.month AND k.agent_id = f.agent_id
                             AND k.kpi = f.kpi AND k.source = 'bdo'
                            WHERE f.month = ? ORDER BY f.id DESC");
      $det->execute(array($month));
      $mismatched = $det->fetchAll();

      /* MATCHED rows: every BDO live mark that the uploaded file confirmed.
       * The rule mirrors what flags check: a bdo mark is "matched" when the
       * uploaded file's own row for that agent/month agrees (served=SERVED for
       * served KPI, apk YES for apk, visit YES for visit, activeness ACTIVE
       * for active). */
      $mq = db()->prepare("SELECT k.bdo, k.kpi, k.at, a.name agent_name, a.acc, a.branch, a.station
                           FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                           JOIN service_history s ON s.agent_id = k.agent_id AND s.month = k.month AND s.source = 'weekly'
                           WHERE k.month = ? AND k.source = 'bdo'
                             AND ( (k.kpi = 'served' AND s.served_status = 'SERVED')
                                OR (k.kpi = 'visit'  AND s.odk = 'YES')
                                OR (k.kpi = 'apk'    AND s.apk = 'YES')
                                OR (k.kpi = 'active' AND LOWER(s.activeness) LIKE 'activ%') )
                           GROUP BY k.bdo, k.kpi, k.agent_id
                           ORDER BY k.at DESC");
      $mq->execute(array($month));
      $matched = $mq->fetchAll();

      /* Per-BDO x per-KPI grid: how many claims matched vs how many flagged. */
      $grid = array();
      foreach ($matched as $r) {
        $b = $r['bdo']; $k = $r['kpi'];
        if (!isset($grid[$b])) $grid[$b] = array('bdo' => $b, 'matched' => 0, 'flagged' => 0,
          'served' => array('m'=>0,'f'=>0), 'visit' => array('m'=>0,'f'=>0),
          'apk' => array('m'=>0,'f'=>0), 'active' => array('m'=>0,'f'=>0));
        $grid[$b]['matched']++;
        if (isset($grid[$b][$k])) $grid[$b][$k]['m']++;
      }
      foreach ($mismatched as $r) {
        $b = $r['bdo']; $k = $r['kpi'];
        if (!isset($grid[$b])) $grid[$b] = array('bdo' => $b, 'matched' => 0, 'flagged' => 0,
          'served' => array('m'=>0,'f'=>0), 'visit' => array('m'=>0,'f'=>0),
          'apk' => array('m'=>0,'f'=>0), 'active' => array('m'=>0,'f'=>0));
        $grid[$b]['flagged']++;
        if (isset($grid[$b][$k])) $grid[$b][$k]['f']++;
      }
      $grid = array_values($grid);
      usort($grid, function ($a, $b) { return $b['flagged'] - $a['flagged']; });

      respond(array('month' => $month, 'rank' => $rank, 'flags' => $mismatched,
                    'matched' => $matched, 'grid' => $grid));
    }

    /* BDO ranking for a day / ISO week / month: unique served, visits, activeness, APK. */
    case 'rank_get': {
      $u = require_auth();
      $period = (string)($_GET['period'] ?? 'daily');
      $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_GET['date'] ?? '')) ? $_GET['date'] : date('Y-m-d');
      if ($period === 'weekly') {
        $ts = strtotime($date);
        $from = date('Y-m-d', strtotime('monday this week', $ts));
        $to = date('Y-m-d', strtotime('sunday this week', $ts));
      } elseif ($period === 'monthly') {
        $from = substr($date, 0, 7) . '-01';
        $to = date('Y-m-t', strtotime($from));
      } else { $from = $date; $to = $date; }
      $st = db()->prepare('SELECT bdo, kpi, COUNT(*) n FROM agent_month_kpi
                           WHERE DATE(at) BETWEEN ? AND ? AND bdo NOT IN ("partners","unassigned")
                           GROUP BY bdo, kpi');
      $st->execute(array($from, $to));
      $byBdo = array(); $hasApk = false;
      foreach ($st->fetchAll() as $r) {
        if (!isset($byBdo[$r['bdo']])) $byBdo[$r['bdo']] = array('bdo' => $r['bdo'], 'served' => 0, 'visit' => 0, 'active' => 0, 'apk' => 0);
        $byBdo[$r['bdo']][$r['kpi']] = (int)$r['n'];
        if ($r['kpi'] === 'apk') $hasApk = true;
      }
      $names = array();
      foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $n) $names[$n['username']] = $n['name'];
      $rows = array_values($byBdo);
      foreach ($rows as &$r2) { $r2['name'] = isset($names[$r2['bdo']]) ? $names[$r2['bdo']] : $r2['bdo']; }
      unset($r2);
      usort($rows, function ($a, $b) { return ($b['served'] - $a['served']) ?: ($b['visit'] - $a['visit']); });
      respond(array('period' => $period, 'from' => $from, 'to' => $to, 'hasApk' => $hasApk, 'rows' => $rows));
    }

    /* ================= PHYSICAL LOCATION TOOLS ================= */

    case 'agent_location_set': {
      $u = require_auth(); require_perm($u, 'mybase', 'e');
      $agentId = (int)bval('agentId');
      $loc = trim((string)bval('location'));
      if ($loc === '') fail('Type the physical location');
      if (mb_strlen($loc) < 3) fail('Describe the place properly - a few words a colleague can follow');
      $ck = db()->prepare('SELECT id FROM agents WHERE id = ?');
      $ck->execute(array($agentId));
      if (!$ck->fetch()) fail('No such agent', 404);
      /* ANY officer may correct ANY agent's location (v1.99) - the one who
       * stands in front of the shop knows best. Who did it is stamped on the
       * agent and every change is logged, so nothing is lost. */
      $changed = set_agent_location($agentId, $loc, $u['username']);
      if ($changed) audit($u['id'], 'location_set', 'agent=' . $agentId);
      respond(array('ok' => true, 'changed' => $changed, 'locBy' => $u['username'], 'locByName' => (string)$u['name']));
    }

    /*
     * AGENT LOCATIONS (v2.1): every agent a BDO answers for - the ones in his
     * branches, or his round when he holds no branch - served or not, with
     * where he is, so the BDO can fill in every missing place from one list.
     * Each agent also says what the bank's latest file shows for him this
     * month. The office gets a count per BDO and can open any BDO's list.
     */
    case 'locations_get': {
      $u = require_auth();
      $mgr = is_manager($u);
      if (!$mgr && !can($u, 'mybase', 'v')) fail('No access', 403);
      $pdo = db();
      $month = open_month();
      $ex = perf_station_sql('a', $month);
      $names = array();
      foreach ($pdo->query("SELECT username, name FROM users WHERE role = 'bdo' AND active = 1 ORDER BY name")->fetchAll() as $r) $names[$r['username']] = $r['name'];
      /* the bank's latest month on file */
      $cm = $pdo->query('SELECT MAX(month) m FROM crdb_days')->fetch();
      $crdbMonth = (string)($cm['m'] ?? '');
      $bdo = $mgr ? trim((string)($_GET['bdo'] ?? '')) : $u['username'];
      $out = array('manager' => $mgr, 'month' => $month, 'crdbMonth' => $crdbMonth, 'bdo' => $bdo,
                   'bdoName' => $names[$bdo] ?? $bdo, 'summary' => array(), 'items' => array(), 'branches' => array(), 'byRound' => false);
      if ($mgr && $bdo === '') {
        /* one line per BDO: how many of his agents have a place */
        $per = array();
        foreach ($names as $w => $n) $per[$w] = array('bdo' => $w, 'name' => $n, 'branches' => array(), 'total' => 0, 'located' => 0);
        foreach ($pdo->query('SELECT branch, bdo FROM bdo_branches ORDER BY branch')->fetchAll() as $r) {
          if (isset($per[$r['bdo']])) $per[$r['bdo']]['branches'][] = $r['branch'];
        }
        $q = $pdo->query("SELECT bb.bdo, COUNT(*) n, SUM(TRIM(a.physical_location) <> '') located
                          FROM agents a JOIN bdo_branches bb ON bb.branch = a.branch WHERE 1$ex GROUP BY bb.bdo");
        foreach ($q->fetchAll() as $r) if (isset($per[$r['bdo']])) { $per[$r['bdo']]['total'] = (int)$r['n']; $per[$r['bdo']]['located'] = (int)$r['located']; }
        /* an officer with no branch: his round this month */
        $q = $pdo->prepare("SELECT b.bdo, COUNT(*) n, SUM(TRIM(a.physical_location) <> '') located
                            FROM base b JOIN agents a ON a.id = b.agent_id WHERE b.month = ?$ex GROUP BY b.bdo");
        $q->execute(array($month));
        foreach ($q->fetchAll() as $r) if (isset($per[$r['bdo']]) && !$per[$r['bdo']]['branches']) {
          $per[$r['bdo']]['total'] = (int)$r['n']; $per[$r['bdo']]['located'] = (int)$r['located'];
        }
        $nb = $pdo->query("SELECT COUNT(*) n, SUM(TRIM(a.physical_location) <> '') located FROM agents a
                           WHERE NOT EXISTS (SELECT 1 FROM bdo_branches bb WHERE bb.branch = a.branch)$ex")->fetch();
        $out['summary'] = array_values($per);
        $out['noBranch'] = array('total' => (int)$nb['n'], 'located' => (int)$nb['located']);
        respond($out);
      }
      if (!isset($names[$bdo])) fail('No such BDO', 404);
      $bq = $pdo->prepare('SELECT branch FROM bdo_branches WHERE bdo = ? ORDER BY branch');
      $bq->execute(array($bdo));
      foreach ($bq->fetchAll() as $r) $out['branches'][] = (string)$r['branch'];
      $sel = "SELECT a.id, a.acc, a.name, a.phone, a.branch, a.physical_location, a.loc_by, a.loc_at,
                     (SELECT k.bdo FROM agent_month_kpi k WHERE k.month = ? AND k.agent_id = a.id AND k.kpi = 'served' LIMIT 1) served_by,
                     EXISTS(SELECT 1 FROM crdb_served s WHERE s.month = ? AND s.acc = a.acc AND s.m_vol > 0) bank_served,
                     EXISTS(SELECT 1 FROM crdb_unserved un WHERE un.month = ? AND un.acc = a.acc) bank_unserved
              FROM agents a";
      if ($out['branches']) {
        $q = $pdo->prepare($sel . " JOIN bdo_branches bb ON bb.branch = a.branch AND bb.bdo = ? WHERE 1$ex ORDER BY a.branch, a.name");
      } else {
        $out['byRound'] = true;
        $q = $pdo->prepare($sel . " JOIN base b ON b.agent_id = a.id AND b.month = ? AND b.bdo = ? WHERE 1$ex ORDER BY a.branch, a.name");
      }
      $q->execute($out['branches'] ? array($month, $crdbMonth, $crdbMonth, $bdo) : array($month, $crdbMonth, $crdbMonth, $month, $bdo));
      foreach ($q->fetchAll() as $r) {
        $out['items'][] = array('id' => (int)$r['id'], 'acc' => $r['acc'], 'name' => $r['name'], 'phone' => $r['phone'], 'branch' => $r['branch'],
          'physical_location' => (string)$r['physical_location'], 'locBy' => (string)$r['loc_by'], 'locByName' => loc_by_name($r['loc_by']),
          'locAt' => (string)$r['loc_at'], 'servedBy' => (string)$r['served_by'],
          'servedByName' => $r['served_by'] ? ($names[$r['served_by']] ?? $r['served_by']) : '',
          'bank' => (int)$r['bank_served'] ? 'served' : ((int)$r['bank_unserved'] ? 'unserved' : ''));
      }
      respond($out);
    }

    /* every change ever made to one agent's location, newest first */
    case 'agent_location_history': {
      $u = require_auth();
      if (!can($u, 'mybase', 'v') && !can($u, 'agents', 'v')) fail('No access', 403);
      $agentId = (int)($_GET['agentId'] ?? 0);
      $q = db()->prepare('SELECT l.old_loc, l.new_loc, l.by_user, COALESCE(us.name, l.by_user) by_name, l.at
                          FROM agent_location_log l LEFT JOIN users us ON us.username = l.by_user
                          WHERE l.agent_id = ? ORDER BY l.at DESC, l.id DESC LIMIT 50');
      $q->execute(array($agentId));
      respond(array('items' => $q->fetchAll()));
    }

    /* ================= LAST MONTH'S UNSERVED (v1.99) =================
     *
     * At the start of each month the OM uploads the Excel of transacting
     * agents nobody served last month: acc number, acc name, branch and
     * activation status. Each BDO sees the ones in HIS branches (the OM's
     * branch assignment), with whether anyone has served them yet this month.
     * One list per month; uploading the same month again replaces it.
     */
    case 'unserved_upload': {
      $u = require_auth(); require_manager($u);
      $month = trim((string)bval('month'));
      if (!preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) fail('Which month were they unserved? (YYYY-MM)');
      $rows = bval('rows', array());
      if (!is_array($rows) || !count($rows)) fail('No rows provided');
      $clean = array(); $seen = array();
      foreach ($rows as $raw) {
        if (!is_array($raw)) continue;
        $idx = row_index($raw);
        $acc = trim((string)pick($idx, array('Acc Number','Account Number','AGENT ACC','Agent Account','Agent Acc No','acc no','account','acc','agentacc')));
        if ($acc === '' || isset($seen[$acc])) continue;
        $seen[$acc] = true;
        $clean[] = array(
          mb_substr($acc, 0, 64),
          mb_substr(trim((string)pick($idx, array('Acc Name','Account Name','AgentName','Agent Name','name'))), 0, 255),
          mb_substr(trim((string)pick($idx, array('Branch','Branch Name','branchname'))), 0, 128),
          mb_substr(strtoupper(trim((string)pick($idx, array('Activation Status','Activation','Activeness','Active Status','Status','act status')))), 0, 32),
        );
      }
      if (!$clean) fail('No usable rows - the sheet needs an Acc Number column (with Acc Name, Branch and Activation Status)');
      $pdo = db();
      $pdo->beginTransaction();
      try {
        $pdo->prepare('DELETE FROM unserved_agents WHERE month = ?')->execute(array($month));
        $ins = $pdo->prepare('INSERT INTO unserved_agents (month, acc, name, branch, act_status, by_user) VALUES (?,?,?,?,?,?)');
        foreach ($clean as $c) $ins->execute(array($month, $c[0], $c[1], $c[2], $c[3], $u['username']));
        $pdo->commit();
      } catch (Exception $e) { $pdo->rollBack(); throw $e; }
      audit($u['id'], 'unserved_upload', $month . ': ' . count($clean) . ' agents');
      respond(array('ok' => true, 'month' => $month, 'count' => count($clean)));
    }

    case 'unserved_erase': {
      $u = require_auth(); require_manager($u);
      $month = trim((string)bval('month'));
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Which month?');
      $d = db()->prepare('DELETE FROM unserved_agents WHERE month = ?');
      $d->execute(array($month));
      audit($u['id'], 'unserved_erase', $month . ': ' . $d->rowCount() . ' rows');
      respond(array('ok' => true, 'removed' => $d->rowCount()));
    }

    case 'unserved_get': {
      $u = require_auth();
      $mgr = is_manager($u);
      if (!$mgr && !can($u, 'mybase', 'v')) fail('No access', 403);
      $months = array();
      foreach (db()->query('SELECT month, COUNT(*) n, MAX(at) at FROM unserved_agents GROUP BY month ORDER BY month DESC LIMIT 24')->fetchAll() as $r) {
        $months[] = array('month' => $r['month'], 'count' => (int)$r['n'], 'at' => (string)$r['at']);
      }
      $month = trim((string)($_GET['month'] ?? ''));
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) $month = $months ? $months[0]['month'] : '';
      $now = open_month();
      /* a BDO sees his own branches only - the ones the OM assigned him */
      $myBranches = array();
      if (!$mgr) {
        $bq = db()->prepare('SELECT branch FROM bdo_branches WHERE bdo = ? ORDER BY branch');
        $bq->execute(array($u['username']));
        foreach ($bq->fetchAll() as $r) $myBranches[] = (string)$r['branch'];
      }
      $items = array();
      if ($month !== '' && ($mgr || $myBranches)) {
        $sql = 'SELECT un.acc, un.name, un.branch, un.act_status,
                       a.id agent_id, a.phone, a.physical_location, a.loc_by, a.loc_at, a.act_current,
                       (SELECT k.bdo FROM agent_month_kpi k WHERE k.agent_id = a.id AND k.month = ? AND k.kpi = "served" LIMIT 1) served_by
                FROM unserved_agents un LEFT JOIN agents a ON a.acc = un.acc
                WHERE un.month = ?';
        $vals = array($now, $month);
        if (!$mgr) {
          $sql .= ' AND LOWER(TRIM(un.branch)) IN (SELECT LOWER(TRIM(bb.branch)) FROM bdo_branches bb WHERE bb.bdo = ?)';
          $vals[] = $u['username'];
        }
        $sql .= ' ORDER BY un.branch, un.name';
        $q = db()->prepare($sql);
        $q->execute($vals);
        foreach ($q->fetchAll() as $r) {
          $items[] = array(
            'acc' => $r['acc'], 'name' => $r['name'], 'branch' => $r['branch'], 'actStatus' => $r['act_status'],
            'id' => $r['agent_id'] !== null ? (int)$r['agent_id'] : 0,
            'phone' => (string)$r['phone'], 'physical_location' => (string)$r['physical_location'],
            'locBy' => (string)$r['loc_by'], 'locByName' => loc_by_name($r['loc_by']), 'locAt' => (string)$r['loc_at'],
            'servedBy' => (string)$r['served_by'], 'servedByName' => $r['served_by'] ? loc_by_name($r['served_by']) : '',
          );
        }
      }
      respond(array('month' => $month, 'months' => $months, 'openMonth' => $now, 'manager' => $mgr,
                    'branches' => $myBranches, 'items' => $items));
    }

    /* ================= CRDB DAILY SERVICING FILE (v2.0) ================= */
    /*
     * The OM uploads the file CRDB mails every morning. The browser reads both
     * sheets and sends tidy rows: served (one per till and agent: month-to-date
     * and yesterday's float) and unserved (mapped agents with nothing this
     * month). The same day again replaces that day. An older day than the
     * month's latest only fills its own day - the month-to-date lists stay on
     * the newest file.
     */
    case 'crdb_upload': {
      $u = require_auth(); require_manager($u);
      $day = trim((string)bval('day'));
      if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $day, $dm) || !checkdate((int)$dm[2], (int)$dm[3], (int)$dm[1])) fail('Which day is the report for? (YYYY-MM-DD)');
      $month = substr($day, 0, 7);
      $served = bval('served', array());
      $unserved = bval('unserved', array());
      if (!is_array($served) || !count($served)) fail('No served rows - is this the CRDB servicing file?');
      if (!is_array($unserved)) $unserved = array();
      $S = array();
      foreach ($served as $r) {
        if (!is_array($r)) continue;
        $pos = mb_substr(strtoupper(trim((string)($r['pos'] ?? ''))), 0, 32);
        $acc = mb_substr(trim((string)($r['acc'] ?? '')), 0, 64);
        if ($pos === '' || $acc === '') continue;
        $S[$pos . '|' . $acc] = array(
          'pos' => $pos, 'acc' => $acc, 'name' => mb_substr(trim((string)($r['name'] ?? '')), 0, 255),
          'mv' => (int)round(num($r['mv'] ?? 0)), 'mvol' => (int)num($r['mvol'] ?? 0),
          'yv' => (int)round(num($r['yv'] ?? 0)), 'yvol' => (int)num($r['yvol'] ?? 0),
          'ov' => (int)round(num($r['ov'] ?? 0)), 'ovol' => (int)num($r['ovol'] ?? 0),
          'iv' => (int)round(num($r['iv'] ?? 0)), 'ivol' => (int)num($r['ivol'] ?? 0),
        );
      }
      if (!$S) fail('No usable served rows - the sheet needs SA and AGENT columns');
      $U = array();
      foreach ($unserved as $r) {
        if (!is_array($r)) continue;
        $acc = mb_substr(trim((string)($r['acc'] ?? '')), 0, 64);
        if ($acc === '') continue;
        $U[$acc] = mb_substr(trim((string)($r['name'] ?? '')), 0, 255);
      }
      /* the headline figures, the same as the bank's mail */
      $yv = 0; $yvol = 0; $mv = 0; $mvol = 0; $yA = array(); $mA = array(); $tills = array();
      /* an agent whose whole month is yesterday was served for the first time this month */
      $accY = array(); $accM = array();
      foreach ($S as $r) { $accY[$r['acc']] = ($accY[$r['acc']] ?? 0) + $r['yvol']; $accM[$r['acc']] = ($accM[$r['acc']] ?? 0) + $r['mvol']; }
      foreach ($S as $r) {
        $yv += $r['yv']; $yvol += $r['yvol']; $mv += $r['mv']; $mvol += $r['mvol'];
        if ($r['yvol'] > 0) $yA[$r['acc']] = true;
        if ($r['mvol'] > 0) $mA[$r['acc']] = true;
        $tills[$r['pos']] = true;
      }
      $mapped = (int)bval('mapped', 0);
      if ($mapped <= 0) $mapped = count($mA) + count($U);
      $pdo = db();
      $lq = $pdo->prepare('SELECT MAX(day) d FROM crdb_days WHERE month = ?');
      $lq->execute(array($month));
      $latest = (string)($lq->fetch()['d'] ?? '');
      $isLatest = ($latest === '' || $day >= $latest);
      $pdo->beginTransaction();
      try {
        $pdo->prepare('DELETE FROM crdb_daily WHERE day = ?')->execute(array($day));
        $ins = $pdo->prepare('INSERT INTO crdb_daily (day, pos, acc, name, value, vol, new_month) VALUES (?,?,?,?,?,?,?)');
        foreach ($S as $r) if ($r['yvol'] > 0 || $r['yv'] > 0) {
          $isNew = ($accY[$r['acc']] > 0 && $accY[$r['acc']] >= $accM[$r['acc']]) ? 1 : 0;
          $ins->execute(array($day, $r['pos'], $r['acc'], $r['name'], $r['yv'], $r['yvol'], $isNew));
        }
        if ($isLatest) {
          $pdo->prepare('DELETE FROM crdb_served WHERE month = ?')->execute(array($month));
          $ins = $pdo->prepare('INSERT INTO crdb_served (month, pos, acc, name, m_value, m_vol, out_value, out_vol, in_value, in_vol, as_of) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
          foreach ($S as $r) $ins->execute(array($month, $r['pos'], $r['acc'], $r['name'], $r['mv'], $r['mvol'], $r['ov'], $r['ovol'], $r['iv'], $r['ivol'], $day));
          if ($U) {
            $pdo->prepare('DELETE FROM crdb_unserved WHERE month = ?')->execute(array($month));
            $ins = $pdo->prepare('INSERT INTO crdb_unserved (month, acc, name, as_of) VALUES (?,?,?,?)');
            foreach ($U as $acc => $nm) $ins->execute(array($month, $acc, $nm, $day));
          }
        }
        $pdo->prepare('REPLACE INTO crdb_days (day, month, y_value, y_vol, y_agents, m_value, m_vol, m_agents, mapped, unserved, by_user)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?)')
            ->execute(array($day, $month, $yv, $yvol, count($yA), $mv, $mvol, count($mA), $mapped, count($U), $u['username']));
        $ti = $pdo->prepare('INSERT IGNORE INTO crdb_tills (pos, by_user) VALUES (?,?)');
        foreach (array_keys($tills) as $p) $ti->execute(array($p, $u['username']));
        $pdo->commit();
      } catch (Exception $e) { $pdo->rollBack(); throw $e; }
      /* the bank's serves become the month's served marks (v2.1) */
      list($credited, $notListed) = crdb_credit_served($month, $u['username']);
      /* each BDO hears what his branches did yesterday - only for a current
       * file, never when an old day is filled in after the fact */
      $told = 0;
      if ($isLatest && $day >= date('Y-m-d', strtotime('-4 days'))) $told = crdb_notify_bdos($day);
      audit($u['id'], 'crdb_upload', $day . ': ' . count($S) . ' served rows, ' . count($U) . ' unserved, ' . $credited . ' credited');
      respond(array('ok' => true, 'day' => $day, 'month' => $month, 'latest' => $isLatest,
                    'servedRows' => count($S), 'unserved' => count($U), 'yValue' => $yv, 'yVol' => $yvol,
                    'credited' => $credited, 'notListed' => $notListed, 'told' => $told, 'closed' => month_status($month) === 'CLOSED'));
    }

    case 'crdb_erase': {
      $u = require_auth(); require_manager($u);
      $month = trim((string)bval('month'));
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Which month?');
      $pdo = db();
      $n = 0;
      foreach (array('DELETE FROM crdb_served WHERE month = ?', 'DELETE FROM crdb_unserved WHERE month = ?', 'DELETE FROM crdb_days WHERE month = ?') as $sql) {
        $d = $pdo->prepare($sql); $d->execute(array($month)); $n += $d->rowCount();
      }
      /* day < the next month's 1st: a -31 bound is not a date in a 30-day month */
      $d = $pdo->prepare('DELETE FROM crdb_daily WHERE day >= ? AND day < ?');
      $d->execute(array($month . '-01', next_month($month) . '-01'));
      /* and the served marks the files gave - a BDO's own ticks stay */
      if (month_status($month) !== 'CLOSED') {
        $pdo->prepare("DELETE FROM agent_month_kpi WHERE month = ? AND kpi = 'served' AND source = 'crdb'")->execute(array($month));
      }
      audit($u['id'], 'crdb_erase', $month);
      respond(array('ok' => true));
    }

    /* who holds a till and where it sits - the OM's to set */
    case 'crdb_till_set': {
      $u = require_auth(); require_manager($u);
      $pos = mb_substr(strtoupper(trim((string)bval('pos'))), 0, 32);
      if ($pos === '') fail('Which till (POS number)?');
      $bdo = trim((string)bval('bdo'));
      if ($bdo !== '') {
        $bq = db()->prepare("SELECT 1 FROM users WHERE username = ? AND role = 'bdo'");
        $bq->execute(array($bdo));
        if (!$bq->fetch()) fail('That BDO does not exist');
      }
      if (bval('remove', false)) {
        db()->prepare('DELETE FROM crdb_tills WHERE pos = ?')->execute(array($pos));
        audit($u['id'], 'crdb_till_remove', $pos);
        respond(array('ok' => true));
      }
      db()->prepare('INSERT INTO crdb_tills (pos, label, bdo, location, by_user) VALUES (?,?,?,?,?)
                     ON DUPLICATE KEY UPDATE label = VALUES(label), bdo = VALUES(bdo), location = VALUES(location), by_user = VALUES(by_user), at = NOW()')
          ->execute(array($pos, mb_substr(trim((string)bval('label')), 0, 64), $bdo, mb_substr(trim((string)bval('location')), 0, 255), $u['username']));
      audit($u['id'], 'crdb_till_set', $pos . ' -> ' . ($bdo ?: 'nobody'));
      respond(array('ok' => true));
    }

    /*
     * Everything the CRDB tab shows for one month: the bank's headline as of
     * the latest day, the day-by-day trend, every till's share, every BDO
     * (his tills, his branches' coverage, and how many of his "served" ticks
     * the bank confirms), and the served / not-served agent lists. A BDO
     * sees the team figures, his own row and the agents in his branches.
     */
    case 'crdb_get': {
      $u = require_auth();
      $mgr = is_manager($u);
      if (!$mgr && !can($u, 'mybase', 'v')) fail('No access', 403);
      $pdo = db();
      $months = array();
      foreach ($pdo->query('SELECT month, MAX(day) d, COUNT(*) n FROM crdb_days GROUP BY month ORDER BY month DESC LIMIT 24')->fetchAll() as $r) {
        $months[] = array('month' => $r['month'], 'last' => (string)$r['d'], 'days' => (int)$r['n']);
      }
      $month = trim((string)($_GET['month'] ?? ''));
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) $month = $months ? $months[0]['month'] : '';
      $out = array('month' => $month, 'months' => $months, 'manager' => $mgr, 'me' => $u['username'],
                   'days' => array(), 'tills' => array(), 'bdos' => array(), 'served' => array(), 'unserved' => array(), 'branches' => array());
      if ($month === '') respond($out);

      $dq = $pdo->prepare('SELECT * FROM crdb_days WHERE month = ? ORDER BY day');
      $dq->execute(array($month));
      foreach ($dq->fetchAll() as $r) {
        $out['days'][] = array('day' => $r['day'], 'yValue' => (int)$r['y_value'], 'yVol' => (int)$r['y_vol'], 'yAgents' => (int)$r['y_agents'],
          'mValue' => (int)$r['m_value'], 'mVol' => (int)$r['m_vol'], 'mAgents' => (int)$r['m_agents'],
          'mapped' => (int)$r['mapped'], 'unserved' => (int)$r['unserved'], 'at' => (string)$r['at']);
      }
      $last = $out['days'] ? $out['days'][count($out['days']) - 1]['day'] : '';
      $out['last'] = $last;
      $aq = $pdo->prepare('SELECT MAX(as_of) d FROM crdb_served WHERE month = ?');
      $aq->execute(array($month));
      $out['asOf'] = (string)($aq->fetch()['d'] ?? '');
      $from = $month . '-01'; $to = next_month($month) . '-01';

      /* every BDO's branches - the agent list's branch decides whose agent he is */
      $branchOf = array();
      foreach ($pdo->query('SELECT branch, bdo FROM bdo_branches ORDER BY branch')->fetchAll() as $r) {
        $branchOf[strtolower(trim($r['branch']))] = $r['bdo'];
        if (!$mgr && $r['bdo'] === $u['username']) $out['branches'][] = $r['branch'];
      }
      $names = array();
      foreach ($pdo->query("SELECT username, name FROM users WHERE role = 'bdo'")->fetchAll() as $r) $names[$r['username']] = $r['name'];

      /* the tills */
      $T = array();
      foreach ($pdo->query('SELECT pos, label, bdo, location FROM crdb_tills ORDER BY pos')->fetchAll() as $r) {
        $T[$r['pos']] = array('pos' => $r['pos'], 'label' => $r['label'], 'bdo' => $r['bdo'], 'bdoName' => $names[$r['bdo']] ?? $r['bdo'],
          'location' => $r['location'], 'mValue' => 0, 'mVol' => 0, 'agents' => 0, 'outValue' => 0, 'inValue' => 0,
          'yValue' => 0, 'yVol' => 0, 'yAgents' => 0, 'lastDay' => '', 'activeDays' => 0);
      }
      $q = $pdo->prepare('SELECT pos, SUM(m_value) mv, SUM(m_vol) mvol, COUNT(DISTINCT acc) n, SUM(out_value) ov, SUM(in_value) iv
                          FROM crdb_served WHERE month = ? GROUP BY pos');
      $q->execute(array($month));
      foreach ($q->fetchAll() as $r) {
        if (!isset($T[$r['pos']])) $T[$r['pos']] = array('pos' => $r['pos'], 'label' => '', 'bdo' => '', 'bdoName' => '', 'location' => '',
          'yValue' => 0, 'yVol' => 0, 'yAgents' => 0, 'lastDay' => '', 'activeDays' => 0);
        $T[$r['pos']]['mValue'] = (int)$r['mv']; $T[$r['pos']]['mVol'] = (int)$r['mvol']; $T[$r['pos']]['agents'] = (int)$r['n'];
        $T[$r['pos']]['outValue'] = (int)$r['ov']; $T[$r['pos']]['inValue'] = (int)$r['iv'];
      }
      if ($last !== '') {
        $q = $pdo->prepare('SELECT pos, SUM(value) v, SUM(vol) n, COUNT(DISTINCT acc) a FROM crdb_daily WHERE day = ? GROUP BY pos');
        $q->execute(array($last));
        foreach ($q->fetchAll() as $r) if (isset($T[$r['pos']])) {
          $T[$r['pos']]['yValue'] = (int)$r['v']; $T[$r['pos']]['yVol'] = (int)$r['n']; $T[$r['pos']]['yAgents'] = (int)$r['a'];
        }
      }
      $q = $pdo->prepare('SELECT pos, MAX(day) d, COUNT(DISTINCT CASE WHEN day >= ? AND day < ? THEN day END) n FROM crdb_daily GROUP BY pos');
      $q->execute(array($from, $to));
      foreach ($q->fetchAll() as $r) if (isset($T[$r['pos']])) { $T[$r['pos']]['lastDay'] = (string)$r['d']; $T[$r['pos']]['activeDays'] = (int)$r['n']; }
      foreach ($T as $p => $x) {
        foreach (array('mValue', 'mVol', 'agents', 'outValue', 'inValue') as $k) if (!isset($T[$p][$k])) $T[$p][$k] = 0;
      }

      /* the agents the bank served this month, one row per agent */
      $tick = array();   /* acc => bdo who ticked him served this month */
      $credit = array(); /* acc => who holds the month's served mark, and how */
      $q = $pdo->prepare("SELECT a.acc, k.bdo, k.source FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                          WHERE k.month = ? AND k.kpi = 'served'");
      $q->execute(array($month));
      foreach ($q->fetchAll() as $r) {
        $credit[(string)$r['acc']] = array((string)$r['bdo'], (string)$r['source']);
        if ($r['source'] === 'bdo') $tick[(string)$r['acc']] = (string)$r['bdo'];
      }
      $yday = array();
      if ($last !== '') {
        $q = $pdo->prepare('SELECT acc, SUM(value) v FROM crdb_daily WHERE day = ? GROUP BY acc');
        $q->execute(array($last));
        foreach ($q->fetchAll() as $r) $yday[(string)$r['acc']] = (int)$r['v'];
      }
      $q = $pdo->prepare("SELECT s.acc, MAX(s.name) name, SUM(s.m_value) mv, SUM(s.m_vol) mvol, SUM(s.out_value) ov, SUM(s.in_value) iv,
                                 GROUP_CONCAT(DISTINCT s.pos ORDER BY s.pos SEPARATOR ' ') tills,
                                 MAX(a.id) agent_id, MAX(a.branch) branch, MAX(a.phone) phone, MAX(a.physical_location) loc
                          FROM crdb_served s LEFT JOIN agents a ON a.acc = s.acc
                          WHERE s.month = ? GROUP BY s.acc ORDER BY mv DESC");
      $q->execute(array($month));
      $B = array();   /* per BDO, by branch: served agents and their float */
      $bankServed = array();
      foreach ($q->fetchAll() as $r) {
        $acc = (string)$r['acc'];
        $bankServed[$acc] = true;
        $owner = $branchOf[strtolower(trim((string)$r['branch']))] ?? '';
        if ($owner !== '') {
          if (!isset($B[$owner])) $B[$owner] = array('served' => 0, 'unserved' => 0, 'value' => 0);
          $B[$owner]['served']++; $B[$owner]['value'] += (int)$r['mv'];
        }
        if (!$mgr && $owner !== $u['username']) continue;
        $out['served'][] = array('acc' => $acc, 'name' => $r['name'], 'mValue' => (int)$r['mv'], 'mVol' => (int)$r['mvol'],
          'outValue' => (int)$r['ov'], 'inValue' => (int)$r['iv'], 'yValue' => $yday[$acc] ?? 0, 'tills' => (string)$r['tills'],
          'id' => $r['agent_id'] !== null ? (int)$r['agent_id'] : 0, 'branch' => (string)$r['branch'], 'phone' => (string)$r['phone'],
          'location' => (string)$r['loc'], 'bdo' => $owner, 'bdoName' => $owner !== '' ? ($names[$owner] ?? $owner) : '',
          'creditTo' => isset($credit[$acc]) ? ($names[$credit[$acc][0]] ?? $credit[$acc][0]) : '',
          'creditBy' => isset($credit[$acc]) ? $credit[$acc][1] : '');
      }
      /* the agents the bank says nobody served this month */
      $q = $pdo->prepare("SELECT un.acc, un.name, a.id agent_id, a.branch, a.phone, a.physical_location loc,
                                 (SELECT MAX(d.day) FROM crdb_daily d WHERE d.acc = un.acc) last_day
                          FROM crdb_unserved un LEFT JOIN agents a ON a.acc = un.acc
                          WHERE un.month = ? ORDER BY a.branch, un.name");
      $q->execute(array($month));
      $claimsBad = array();   /* BDO => ticks the bank does not show */
      foreach ($q->fetchAll() as $r) {
        $acc = (string)$r['acc'];
        $owner = $branchOf[strtolower(trim((string)$r['branch']))] ?? '';
        if ($owner !== '') {
          if (!isset($B[$owner])) $B[$owner] = array('served' => 0, 'unserved' => 0, 'value' => 0);
          $B[$owner]['unserved']++;
        }
        if (!$mgr && $owner !== $u['username']) continue;
        $tb = $tick[$acc] ?? '';
        $out['unserved'][] = array('acc' => $acc, 'name' => $r['name'], 'id' => $r['agent_id'] !== null ? (int)$r['agent_id'] : 0,
          'branch' => (string)$r['branch'], 'phone' => (string)$r['phone'], 'location' => (string)$r['loc'],
          'lastDay' => (string)$r['last_day'], 'bdo' => $owner, 'bdoName' => $owner !== '' ? ($names[$owner] ?? $owner) : '',
          'tickedBy' => $tb, 'tickedByName' => $tb !== '' ? ($names[$tb] ?? $tb) : '');
      }

      /* every BDO: his tills, his branches, his ticks against the bank */
      $ticks = array();
      foreach ($tick as $acc => $who) {
        if (!isset($ticks[$who])) $ticks[$who] = array('n' => 0, 'ok' => 0);
        $ticks[$who]['n']++;
        if (isset($bankServed[$acc])) $ticks[$who]['ok']++;
      }
      foreach ($pdo->query("SELECT username, name FROM users WHERE role = 'bdo' AND active = 1 ORDER BY name")->fetchAll() as $r) {
        $w = $r['username'];
        if (!$mgr && $w !== $u['username']) continue;
        $row = array('bdo' => $w, 'name' => $r['name'], 'tills' => array(), 'tillValue' => 0, 'tillVol' => 0, 'tillAgents' => 0,
          'tillYValue' => 0, 'tillYVol' => 0, 'served' => $B[$w]['served'] ?? 0, 'unserved' => $B[$w]['unserved'] ?? 0,
          'branchValue' => $B[$w]['value'] ?? 0, 'ticks' => $ticks[$w]['n'] ?? 0, 'ticksOk' => $ticks[$w]['ok'] ?? 0);
        foreach ($T as $t0) if ($t0['bdo'] === $w) {
          $row['tills'][] = $t0['pos'];
          $row['tillValue'] += $t0['mValue']; $row['tillVol'] += $t0['mVol']; $row['tillAgents'] += $t0['agents'];
          $row['tillYValue'] += $t0['yValue']; $row['tillYVol'] += $t0['yVol'];
        }
        $out['bdos'][] = $row;
      }
      /* yesterday, branch by branch (v2.2) - a BDO sees his own branches */
      $out['branchDay'] = array();
      if ($last !== '') {
        foreach (crdb_branch_day($last) as $br) {
          if (!$mgr && $br['bdo'] !== $u['username']) continue;
          $out['branchDay'][] = $br;
        }
      }
      $newAcc = array();
      if ($last !== '') {
        $q = $pdo->prepare('SELECT DISTINCT acc FROM crdb_daily WHERE day = ? AND new_month = 1');
        $q->execute(array($last));
        foreach ($q->fetchAll() as $r) $newAcc[(string)$r['acc']] = true;
      }
      foreach ($out['served'] as $i0 => $s0) $out['served'][$i0]['isNew'] = isset($newAcc[(string)$s0['acc']]);
      $out['tills'] = array_values($T);
      if (!$mgr) {
        $mine = array();
        foreach ($out['tills'] as $t0) if ($t0['bdo'] === $u['username']) $mine[] = $t0;
        $out['tills'] = $mine;
      }
      $out['notInList'] = 0;
      foreach ($out['served'] as $s0) if (!$s0['id']) $out['notInList']++;
      foreach ($out['unserved'] as $s0) if (!$s0['id']) $out['notInList']++;
      $out['bdoChoices'] = array();
      if ($mgr) foreach ($names as $k => $v) $out['bdoChoices'][] = array('username' => $k, 'name' => $v);
      respond($out);
    }

    /* OM/MD: every agent with a known physical location (any time, all history). */
    case 'agents_location_export': {
      $u = require_auth(); require_perm($u, 'agents', 'v');
      $rows = db()->query('SELECT a.acc, a.name, a.phone, a.branch, a.station, a.physical_location,
                             (SELECT k.bdo FROM agent_month_kpi k WHERE k.agent_id = a.id AND k.kpi = "served"
                              ORDER BY k.at DESC LIMIT 1) last_served_by,
                             (SELECT MAX(k.at) FROM agent_month_kpi k WHERE k.agent_id = a.id AND k.kpi = "served") last_served_at
                           FROM agents a WHERE a.physical_location <> ""' . perf_station_sql('a', open_month()) . '
                           ORDER BY a.branch, a.name')->fetchAll();
      respond(array('count' => count($rows), 'items' => $rows));
    }

    /* ================= COMMISSION ================= */

    case 'commission_upload': {
      $u = require_auth(); require_perm($u, 'commission', 'e');
      $month = (string)bval('month');
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Provide month as YYYY-MM');
      if (month_status($month) === 'CLOSED') fail('Month ' . $month . ' is already closed');
      $rows = bval('rows', array());
      $parsed = array();
      $exC = perf_excluded_stations($month);
      foreach ((array)$rows as $raw) {
        $p = parse_commission_row($raw);
        if ($p && !in_array($p['station'], $exC, true)) $parsed[] = $p;
      }
      if (!count($parsed)) fail('No valid rows (need SA Commission and/or Served Status columns)');
      /* The station comes from each row. Only the stations present in THIS
       * file are replaced, so Arusha and Manyara can be loaded separately
       * without one wiping the other. */
      $fallback = strtoupper(trim((string)bval('station')));
      if ($fallback === '') $fallback = station_scope($u);
      $stations = array();
      foreach ($parsed as $i => $p) {
        /* Older commission files carry no SA STATION column. Those rows belong
         * to the station the uploader is currently working in - never to a
         * blank station, which would hide them from every settlement. */
        if ($p['station'] === '') $parsed[$i]['station'] = $fallback;
        $stations[$parsed[$i]['station']] = true;
      }
      $delOne = db()->prepare('DELETE FROM commission_rows WHERE month = ? AND station = ?');
      foreach (array_keys($stations) as $stn) $delOne->execute(array($month, $stn));
      $ins = db()->prepare('INSERT INTO commission_rows (month, acc, name, sa_commission, served_status, station) VALUES (?,?,?,?,?,?)');
      foreach ($parsed as $p) $ins->execute(array($month, $p['acc'], $p['name'], $p['sa'], $p['served'], $p['station']));
      audit($u['id'], 'commission_upload', $month . ' rows=' . count($parsed) . ' stations=' . implode('/', array_keys($stations)));
      respond(array('ok' => true, 'month' => $month, 'rows' => count($parsed), 'stations' => array_keys($stations)));
    }

    case 'commission_get': {
      $u = require_auth(); require_perm($u, 'commission', 'v');
      $month = preg_match('/^\d{4}-\d{2}$/', (string)($_GET['month'] ?? '')) ? $_GET['month'] : open_month();
      /* Commission is settled PER SA STATION: each region earns its own
       * achievement, so one release percentage cannot cover both. */
      $stns = array();
      $sq4 = db()->prepare('SELECT DISTINCT station FROM commission_rows WHERE month = ? ORDER BY station');
      $sq4->execute(array($month));
      foreach ($sq4->fetchAll() as $r4) $stns[] = $r4['station'];
      $stns = perf_stations_filter($stns, $month);

      $station = isset($_GET['station']) ? strtoupper(trim((string)$_GET['station'])) : station_scope($u);
      /* An MD looking at every station still has to settle ONE of them; show
       * the first station on file rather than an empty, unsettleable page. */
      if ($station === '' && count($stns)) $station = $stns[0];

      $cnt = db()->prepare('SELECT COUNT(*) c, SUM(served_status="SERVED") s FROM commission_rows WHERE month = ? AND station = ?');
      $cnt->execute(array($month, $station));
      $c = $cnt->fetch();
      $calc = db()->prepare('SELECT * FROM commission_calc WHERE month = ? AND station = ?');
      $calc->execute(array($month, $station));
      $saved = $calc->fetch() ?: null;

      /* suggested achievement = THAT station's own weighted attainment */
      $oa = office_attainment($month, $station);
      $ach = $oa['achievement'];

      respond(array('month' => $month, 'status' => month_status($month), 'station' => $station,
                    'stations' => $stns, 'targetsFrom' => $oa['targetsFrom'],
                    'uploadedRows' => (int)$c['c'], 'servedRows' => (int)$c['s'],
                    'suggestedAchievement' => $ach, 'saved' => $saved));
    }

    case 'commission_calc': {
      $u = require_auth(); require_perm($u, 'commission', 'e');
      $month = (string)bval('month');
      if (!preg_match('/^\d{4}-\d{2}$/', $month)) fail('Provide month as YYYY-MM');
      /* Settled per SA STATION: each station has its own served list, its own
       * pool and its own attainment, so the release percentage differs. */
      $station = strtoupper(trim((string)bval('station')));
      if ($station === '') $station = station_scope($u);
      $st = db()->prepare('SELECT COUNT(*) c, COALESCE(SUM(sa_commission),0) t FROM commission_rows WHERE month = ? AND station = ? AND served_status = "SERVED"');
      $st->execute(array($month, $station));
      $r = $st->fetch();
      if (!(int)$r['c']) fail('No SERVED rows for ' . $station . ' in ' . $month . '. Upload that station commission file first.');
      $achIn = bval('achievement', null);
      $ach = ($achIn !== null && $achIn !== '') ? (float)$achIn : 0.0;
      $total = (float)$r['t'];
      $fixed = $total * 0.30;
      $variablePool = $total * 0.70;
      $release = release_for($ach);
      $variablePaid = $variablePool * $release;
      $final = $fixed + $variablePaid;
      db()->prepare('INSERT INTO commission_calc (month, station, served_count, total, fixed_pool, variable_pool, achievement, release_pct, variable_paid, final_amount)
                     VALUES (?,?,?,?,?,?,?,?,?,?)
                     ON DUPLICATE KEY UPDATE served_count=VALUES(served_count), total=VALUES(total), fixed_pool=VALUES(fixed_pool),
                       variable_pool=VALUES(variable_pool), achievement=VALUES(achievement), release_pct=VALUES(release_pct),
                       variable_paid=VALUES(variable_paid), final_amount=VALUES(final_amount)')
          ->execute(array($month, $station, (int)$r['c'], $total, $fixed, $variablePool, $ach, $release, $variablePaid, $final));
      audit($u['id'], 'commission_calc', $month . '/' . $station . ' ach=' . $ach . ' final=' . round($final));
      respond(array('ok' => true, 'month' => $month, 'station' => $station, 'calc' => array(
        'servedCount' => (int)$r['c'], 'total' => $total, 'fixedPool' => $fixed, 'variablePool' => $variablePool,
        'achievement' => $ach, 'releasePct' => $release, 'variablePaid' => $variablePaid, 'final' => $final,
      )));
    }

    case 'health': {
      /* Both clocks are reported so a drift between them can be SEEN rather
       * than deduced from odd timestamps weeks later. They must agree. */
      $r = db()->query('SELECT NOW() n, @@session.time_zone tz')->fetch();
      respond(array('ok' => true, 'driver' => 'mysql', 'php' => PHP_VERSION,
                    'phpTime' => date('Y-m-d H:i:s'), 'phpZone' => date_default_timezone_get(),
                    'dbTime' => $r['n'], 'dbZone' => $r['tz'],
                    'clocksAgree' => abs(strtotime($r['n']) - time()) < 120));
    }

    default:
      fail('Unknown action', 404);
  }
} catch (PDOException $e) {
  /* the real reason goes to the server's error log, where it can be read;
   * the person gets something they can act on */
  error_log('IMANI PDO: ' . $e->getMessage());
  http_response_code(500);
  header('Content-Type: application/json; charset=utf-8');
  /* SQLSTATE 22001 = a value too long for its column: say which one, so the
   * fix is "shorten that box", not a call to the developer */
  if ($e->getCode() === '22001' && preg_match("/for column '([a-z_]+)'/i", $e->getMessage(), $m)) {
    echo json_encode(array('error' => 'The ' . str_replace('_', ' ', $m[1]) . ' you typed is too long. Shorten it and try again.'));
  } else {
    echo json_encode(array('error' => 'Database error. Check config.local.php and that the database exists.'));
  }
} catch (Exception $e) {
  http_response_code(500);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode(array('error' => 'Server error. Please try again.'));
}
