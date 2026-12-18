<?php
/* Shared helpers: JSON I/O, session auth, permissions, normalizers. */

error_reporting(E_ALL & ~E_DEPRECATED);
/* The business clock: Dar es Salaam. Identical to the old Africa/Nairobi
 * setting - both are East Africa Time, UTC+3, no daylight saving - so no
 * displayed time moves. Named for the country the business is in. */
date_default_timezone_set('Africa/Dar_es_Salaam');

/* Bumped with every release. The browser compares it against its own copy and
 * warns loudly if only SOME files were uploaded (the classic half-deploy that
 * makes buttons mysteriously stop working). */
define('APP_VERSION', '2.13.0');
ini_set('display_errors', '0');

function respond($data, $status = 200) {
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($data);
  exit;
}
function fail($msg, $status = 400, $extra = null) {
  $out = array('error' => $msg);
  if (is_array($extra)) foreach ($extra as $k => $v) $out[$k] = $v;
  respond($out, $status);
}

function setting_get($name, $default = '') {
  $st = db()->prepare('SELECT value FROM app_settings WHERE name = ?');
  $st->execute(array($name));
  $r = $st->fetch();
  return $r ? $r['value'] : $default;
}
function setting_set($name, $value) {
  db()->prepare('INSERT INTO app_settings (name, value) VALUES (?,?) ON DUPLICATE KEY UPDATE value = VALUES(value)')
      ->execute(array($name, $value));
}

function body() {
  static $b = null;
  if ($b === null) {
    $raw = file_get_contents('php://input');
    $b = $raw ? json_decode($raw, true) : array();
    if (!is_array($b)) $b = array();
  }
  return $b;
}
function bval($key, $default = '') { $b = body(); return isset($b[$key]) ? $b[$key] : $default; }

/* ---------- session / auth ---------- */

function start_session() {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  session_name('IMANISESS');
  session_set_cookie_params(array(
    'lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax',
    'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
  ));
  session_start();
}

function current_user() {
  static $u = false;
  if ($u === false) {
    start_session();
    $u = null;
    /* absolute session lifetime: 12h after sign-in the session dies, even if
     * the phone stayed unlocked all day. Stolen/forgotten sessions expire. */
    if (!empty($_SESSION['uid']) && !empty($_SESSION['auth_at']) &&
        time() - (int)$_SESSION['auth_at'] > 43200) {
      $_SESSION = array();
      session_destroy();
    } elseif (!empty($_SESSION['uid'])) {
      $st = db()->prepare('SELECT * FROM users WHERE id = ? AND active = 1');
      $st->execute(array($_SESSION['uid']));
      $u = $st->fetch() ?: null;
    }
  }
  return $u;
}

function require_auth() {
  $u = current_user();
  if (!$u) fail('Not signed in', 401);
  return $u;
}

/* ---------- permissions ---------- */

function modules_meta() {
  return array(
    array('key'=>'dashboard',  'label'=>'Dashboard'),
    array('key'=>'agents',     'label'=>'Agents'),
    array('key'=>'mybase',     'label'=>'My Agent Base (BDO)'),
    array('key'=>'upload',     'label'=>'Database Upload'),
    array('key'=>'targets',    'label'=>'Monthly Targets'),
    array('key'=>'commission', 'label'=>'Commission & Months'),
    array('key'=>'reports',    'label'=>'Reports & Ranks'),
    array('key'=>'crdb',       'label'=>'CRDB Daily (the bank file)'),
    array('key'=>'admin',      'label'=>'Admin & Permissions'),
  );
}

/* Working days: '1,2,...,7' (Mon=1..Sun=7). Per-user override falls back to global. */
function working_days_for($user) {
  $own = isset($user['working_days']) ? trim((string)$user['working_days']) : '';
  $csv = $own !== '' ? $own : setting_get('working_days', '1,2,3,4,5,6');
  $out = array();
  foreach (explode(',', $csv) as $d) { $d = (int)$d; if ($d >= 1 && $d <= 7) $out[$d] = true; }
  return $out;
}

function perms_for_role($role) {
  $out = array();
  foreach (modules_meta() as $m) $out[$m['key']] = array('v'=>false,'e'=>false,'d'=>false);
  if ($role === 'superadmin') {
    foreach ($out as $k => $x) $out[$k] = array('v'=>true,'e'=>true,'d'=>true);
    return $out;
  }
  $st = db()->prepare('SELECT module, v, e, d FROM permissions WHERE role = ?');
  $st->execute(array($role));
  foreach ($st->fetchAll() as $r) {
    if (isset($out[$r['module']])) $out[$r['module']] = array('v'=>(bool)$r['v'],'e'=>(bool)$r['e'],'d'=>(bool)$r['d']);
  }
  return $out;
}

/*
 * FIELD user = someone who marks KPIs on his own agent base (a BDO).
 * MANAGER = OM / super-admin level, the only ones who may overturn a colleague's
 * work or reach the Data Manager erasers.
 *
 * These are deliberately NOT plain permission checks: if an admin ever ticks
 * "agents: Edit" for the BDO role in Access Control, a BDO must still NOT gain
 * management override powers. Being a field user always wins.
 */
/* Roles that run the office. Their standing NEVER depends on which permission
 * boxes happen to be ticked - an OM who was also given a "my base" tick is
 * still the OM, and must not be demoted into a field user (which would hide
 * the Flags panel, pin him to one station and strip commission figures). */
function is_office_role($user) {
  return in_array($user['role'], array('superadmin', 'md', 'om'), true);
}
function is_field_user($user) {
  if (is_office_role($user)) return false;
  return can($user, 'mybase', 'e');
}
function is_manager($user) {
  if (is_office_role($user)) return true;
  if (is_field_user($user)) return false;   /* a BDO never gains office powers */
  return can($user, 'agents', 'e');         /* team leaders: by permission */
}
function require_manager($user) {
  if (!is_manager($user)) fail('Management access only', 403);
}
/*
 * WHO MAY LOOK AT THE OFFICERS.
 *
 * Wider than management, because the officer window absorbed the old Reports
 * screen: approving route plans and float shortages is the TEAM LEADER's job,
 * and he is not a manager by this app's definition (he cannot overturn a
 * colleague's work). He may read the officers; a field user may not - a BDO
 * has no business browsing his colleagues' rounds.
 */
function require_officer_view($user) {
  if (is_manager($user)) return;
  if (!is_field_user($user) && can($user, 'reports', 'v')) return;
  fail('Management access only', 403);
}

/*
 * ================= THE PRIVILEGE BOUNDARY =================
 *
 * A permission says WHAT you may do. It must never say WHO you may do it to.
 * Holding "Admin: Edit" is the right to run the member list - it is not the
 * right to reach ABOVE yourself, and the two were the same thing until now:
 *
 *   - admin_user_add refused to CREATE a super admin unless you were one,
 *     but admin_user_update happily PROMOTED anyone - including the caller -
 *     to super admin;
 *   - the super-admin guard blocked demoting and disabling that account but
 *     said nothing about its PASSWORD, so instead of demoting the owner you
 *     simply reset his password and signed in as him;
 *   - and admin_perms_save would hand the "admin" module to any role at all,
 *     so one delegated tick could be spread to everybody.
 *
 * All three are the same missing rule, so it lives in one place now: you may
 * not act on an account above your level, and you may not hand out a level
 * you do not hold yourself.
 */
/*
 * THE SETUP PASSWORD.
 *
 * A performance file naming an unknown officer creates his login for him. That
 * account used to be born ACTIVE with a fixed password written into the source
 * - so anyone who could read the code, or guess once, could sign in as any
 * auto-created officer and mark KPIs, claim agents and answer flags as him.
 *
 * New accounts are now born locked with a random password (see the upload).
 * Accounts already carrying the old default are not locked out - that would
 * strand the field team mid-month - but they may do exactly one thing until
 * they fix it: set a new password.
 */
/*
 * A THROTTLE FOR EVERYTHING THAT IS NOT THE LOGIN.
 *
 * The login has had a lockout for a long time; nothing else had anything, so a
 * signed-in account could call the heavy endpoints - imports, whole-team
 * reports, exports - in a loop and flatten a shared-hosting database for
 * everyone. This is a fixed window per user per action: cheap (one upsert and
 * one read), needs no cache server, and forgets by itself.
 *
 * It is a brake, not a wall. Limits are set well above what a person working
 * normally will ever reach, so the only thing that trips them is a script.
 */
function rate_limit($who, $action, $maxHits, $windowSecs) {
  $bucket = substr($who . '|' . $action, 0, 160);
  $now = time();
  $start = $now - ($now % $windowSecs);
  try {
    db()->prepare('INSERT INTO rate_limit (bucket, window_start, hits) VALUES (?,?,1)
                   ON DUPLICATE KEY UPDATE
                     hits = IF(window_start = VALUES(window_start), hits + 1, 1),
                     window_start = VALUES(window_start)')
        ->execute(array($bucket, $start));
    $q = db()->prepare('SELECT hits FROM rate_limit WHERE bucket = ?');
    $q->execute(array($bucket));
    $r = $q->fetch();
    if ($r && (int)$r['hits'] > $maxHits) {
      fail('Too many requests - wait a moment and try again', 429);
    }
  } catch (PDOException $e) {
    /* the table is not there yet on a half-applied upgrade: never block real
     * work because the brake itself is missing */
  }
}

function password_is_default($hash) {
  return (string)$hash !== '' && password_verify('imani123', (string)$hash);
}

function require_can_manage_user($actor, $target) {
  if ($actor['role'] === 'superadmin') return;              /* the top may act on anyone */
  if ($target['role'] === 'superadmin') {
    fail('Only a Super Admin can change a Super Admin account', 403);
  }
}
/* You cannot grant a role you do not hold. */
function require_can_grant_role($actor, $role) {
  if ($role === 'superadmin' && $actor['role'] !== 'superadmin') {
    fail('Only a Super Admin can grant the Super Admin role', 403);
  }
}
/*
 * Nobody edits their OWN role or active flag - not even a super admin, who
 * would otherwise be one request away from locking himself out. Changing
 * somebody's level is a decision about that person, made by another person.
 */
function require_not_self_privilege($actor, $target, $body) {
  if ((int)$actor['id'] !== (int)$target['id']) return;
  if (array_key_exists('role', $body) && (string)$body['role'] !== '' && (string)$body['role'] !== (string)$target['role']) {
    fail('You cannot change your own role - ask another administrator', 403);
  }
  if (array_key_exists('active', $body) && !$body['active']) {
    fail('You cannot deactivate your own account', 403);
  }
}

function can($user, $module, $level) {
  if ($user['role'] === 'superadmin') return true;
  $p = perms_for_role($user['role']);
  return !empty($p[$module][$level]);
}
function require_perm($user, $module, $level) {
  if (!can($user, $module, $level)) fail('Your role does not have ' . $level . ' access to ' . $module, 403);
}

function audit($userId, $action, $detail = '') {
  db()->prepare('INSERT INTO audit (user_id, action, detail) VALUES (?,?,?)')
      ->execute(array($userId, $action, mb_substr($detail, 0, 500)));
}

/*
 * THE ONE WAY AN AGENT'S LOCATION CHANGES (v1.99). Saves the text, stamps
 * who entered it and when (agents.loc_by / loc_at), and keeps the old and
 * new text in agent_location_log so any edit can be traced back. The same
 * text again changes nothing. $isNew = the agent row was just created with
 * this location already in it.
 */
/* the name to print for whoever entered a location: a user's real name,
 * "Performance file" for the office file, blank when nobody is known */
function loc_by_name($username) {
  static $map = null;
  $username = (string)$username;
  if ($username === '') return '';
  if ($username === 'file') return 'Performance file';
  if ($map === null) {
    $map = array();
    foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $r) $map[$r['username']] = (string)$r['name'];
  }
  return isset($map[$username]) && $map[$username] !== '' ? $map[$username] : $username;
}

function set_agent_location($agentId, $loc, $username, $isNew = false) {
  $loc = mb_substr(trim((string)$loc), 0, 255);
  if ($loc === '' || !$agentId) return false;
  $old = '';
  if (!$isNew) {
    $q = db()->prepare('SELECT physical_location FROM agents WHERE id = ?');
    $q->execute(array($agentId));
    $r = $q->fetch();
    if (!$r) return false;
    $old = trim((string)$r['physical_location']);
    if ($old === $loc) return false;
  }
  db()->prepare('UPDATE agents SET physical_location = ?, loc_by = ?, loc_at = NOW() WHERE id = ?')
      ->execute(array($loc, (string)$username, $agentId));
  db()->prepare('INSERT INTO agent_location_log (agent_id, old_loc, new_loc, by_user) VALUES (?,?,?,?)')
      ->execute(array($agentId, mb_substr($old, 0, 255), $loc, (string)$username));
  return true;
}

/*
 * THE BANK SAYS HE WAS SERVED, SO HE WAS (v2.1).
 *
 * Every agent the CRDB file shows with a transaction this month gets the
 * month's "served" mark, unless somebody already holds it - a BDO's own tick
 * is never moved. Credit goes to the BDO who has him in his round this month,
 * else the BDO of his branch, else the BDO holding the till that served him,
 * else 'unassigned'. Marks carry source 'crdb': no proof is asked and no
 * performance file flags them, because they ARE the bank's record. A branch
 * officer's score counts every served agent in his branches whoever holds the
 * mark, so the bank's serves reach his performance either way.
 * Returns array(credited, not in the agent list). A closed month is left alone.
 */
/*
 * THE AGENTS THE BANK'S OWN FILE SHOWS TRANSACTING THIS MONTH.
 *
 * CRDB's daily file is the bank's record of money that actually moved. The
 * office's weekly performance file is one week's paperwork, and it does not
 * list everything the bank saw - a different window, a branch filled in late,
 * an agent served on a day the file does not cover.
 *
 * So where the two disagree about SERVED, the bank's file stands: a serve the
 * bank shows is never taken off because a weekly file is silent about the
 * agent, and the officer is never accused over it (v2.6.1).
 */
function crdb_served_ids($month) {
  $out = array();
  try {
    $q = db()->prepare('SELECT a.id FROM crdb_served s JOIN agents a ON a.acc = s.acc
                        WHERE s.month = ? AND s.m_vol > 0');
    $q->execute(array($month));
    foreach ($q->fetchAll() as $r) $out[(int)$r['id']] = true;
  } catch (Exception $e) { /* no bank file for this month */ }
  return $out;
}

function crdb_credit_served($month, $username) {
  if (month_status($month) === 'CLOSED') return array(0, 0);
  $pdo = db();
  $base = array();
  $q = $pdo->prepare('SELECT agent_id, bdo FROM base WHERE month = ?');
  $q->execute(array($month));
  foreach ($q->fetchAll() as $r) $base[(int)$r['agent_id']] = (string)$r['bdo'];
  $branchOf = array();
  foreach ($pdo->query('SELECT branch, bdo FROM bdo_branches')->fetchAll() as $r) $branchOf[strtolower(trim($r['branch']))] = (string)$r['bdo'];
  /* one row per agent the bank served: our id, his branch, the first till with a holder */
  $q = $pdo->prepare("SELECT s.acc, MAX(a.id) agent_id, MAX(a.branch) branch,
                             MIN(CASE WHEN t.bdo <> '' THEN CONCAT(s.pos, '|', t.bdo) END) till
                      FROM crdb_served s
                      LEFT JOIN agents a ON a.acc = s.acc
                      LEFT JOIN crdb_tills t ON t.pos = s.pos
                      WHERE s.month = ? AND s.m_vol > 0
                      GROUP BY s.acc");
  $q->execute(array($month));
  $has = $pdo->prepare("SELECT 1 FROM agent_month_kpi WHERE month = ? AND agent_id = ? AND kpi = 'served'");
  $ins = $pdo->prepare("INSERT IGNORE INTO agent_month_kpi (month, agent_id, kpi, bdo, source, awarded_by) VALUES (?,?, 'served', ?, 'crdb', ?)");
  $done = 0; $missing = 0;
  foreach ($q->fetchAll() as $r) {
    if ($r['agent_id'] === null) { $missing++; continue; }
    $id = (int)$r['agent_id'];
    $has->execute(array($month, $id));
    if ($has->fetch()) continue;
    $who = $base[$id] ?? '';
    if ($who === '') $who = $branchOf[strtolower(trim((string)$r['branch']))] ?? '';
    if ($who === '' && $r['till']) { $p = explode('|', (string)$r['till'], 2); $who = $p[1] ?? ''; }
    if ($who === '') $who = 'unassigned';
    $ins->execute(array($month, $id, $who, (string)$username));
    $done += $ins->rowCount();
  }
  return array($done, $missing);
}

/*
 * ================= THE BANK'S FILE IS A PERFORMANCE FILE (v2.8) =================
 *
 * The CRDB daily file is a performance file like any other - it simply comes
 * every day instead of every week. An agent it shows transacting this month
 * WAS served, whether or not this week's paperwork happens to list him, so the
 * office result is the UNION of the two files and never the newer one alone.
 *
 * This returns the bank's served agents that the CURRENT performance file does
 * NOT already count - "current" meaning the same file accel_map() reads, the
 * final one if the OM has ticked one, else the newest. Counted per SA station
 * as well as office-wide, because the office result can be read one region at
 * a time and the two must always agree.
 *
 * It is worked out at READING time and never written into the upload snapshot:
 * the snapshot stays the photograph that one file took, so no upload, re-upload
 * or erase can lose the bank's half, in whatever order they arrive.
 *
 * 'unlisted' is however many agents the bank served that are in no agent record
 * of ours. They have no station, so they cannot join any station's attainment
 * and they are NOT counted - the CRDB screen names them, and they belong in the
 * agent list before they can count anywhere.
 */
function crdb_served_extra($month) {
  static $cache = array();
  if (isset($cache[$month])) return $cache[$month];
  $out = array('total' => 0, 'stations' => array(), 'unlisted' => 0, 'days' => 0, 'last' => '');
  try {
    $lu = latest_perf_upload($month);
    $q = db()->prepare("SELECT UPPER(TRIM(a.station)) st, COUNT(DISTINCT a.id) n
                        FROM crdb_served s
                        JOIN agents a ON a.acc = s.acc
                        WHERE s.month = ? AND s.m_vol > 0
                          AND NOT EXISTS (SELECT 1 FROM service_history h
                                          WHERE h.upload_id = ? AND h.agent_id = a.id
                                            AND h.served_status = 'SERVED')
                        GROUP BY UPPER(TRIM(a.station))");
    $q->execute(array($month, $lu ? (int)$lu['id'] : 0));
    /* A blank station cell is the home station, the very rule the performance
     * upload follows - never a region of its own, and never dropped. */
    $home = strtoupper(setting_get('home_station', 'ARUSHA'));
    $ex = perf_excluded_stations($month);
    foreach ($q->fetchAll() as $r) {
      $st = (string)$r['st'] !== '' ? (string)$r['st'] : $home;
      /* a station the office no longer works is not read at all - the same
       * rule the file obeys, so the total still equals the stations summed */
      if (in_array($st, $ex, true)) continue;
      if (!isset($out['stations'][$st])) $out['stations'][$st] = 0;
      $out['stations'][$st] += (int)$r['n'];
      $out['total'] += (int)$r['n'];
    }
    $uq = db()->prepare('SELECT COUNT(DISTINCT s.acc) n FROM crdb_served s
                         LEFT JOIN agents a ON a.acc = s.acc
                         WHERE s.month = ? AND s.m_vol > 0 AND a.id IS NULL');
    $uq->execute(array($month));
    $out['unlisted'] = (int)$uq->fetch()['n'];
    /* and which days of the bank's file the month actually has, so a screen
     * can name the file it is quoting instead of just adding its figure in */
    $dq = db()->prepare('SELECT COUNT(*) n, MAX(day) d FROM crdb_days WHERE month = ?');
    $dq->execute(array($month));
    $dr = $dq->fetch();
    $out['days'] = (int)($dr['n'] ?? 0);
    $out['last'] = (string)($dr['d'] ?? '');
  } catch (Exception $e) { /* no CRDB file for this month yet */ }
  $cache[$month] = $out;
  return $out;
}

/*
 * ONE DAY OF THE BANK'S FILE, BRANCH BY BRANCH (v2.2).
 *
 * For the day: in each branch, how many agents the bank served, for how
 * much and in how many txns, and which of them were served for the FIRST
 * time this month (new). Beside it the month so far: agents in the branch
 * (his whole base), how many the bank has served, and the value. Agents the
 * bank served who are not in our agent list come under branch ''.
 */
function crdb_branch_day($day) {
  $pdo = db();
  $month = substr($day, 0, 7);
  $ex = perf_station_sql('a', $month);
  $key = function ($b) { return strtolower(trim((string)$b)); };
  $B = array();
  $row = function ($name) {
    return array('branch' => (string)$name, 'bdo' => '', 'bdoName' => '', 'base' => 0, 'yAgents' => 0, 'yValue' => 0, 'yVol' => 0,
                 'newCount' => 0, 'newAgents' => array(), 'mAgents' => 0, 'mValue' => 0);
  };
  foreach ($pdo->query("SELECT a.branch, COUNT(*) n FROM agents a WHERE TRIM(a.branch) <> ''$ex GROUP BY a.branch")->fetchAll() as $r) {
    $k = $key($r['branch']);
    if (!isset($B[$k])) $B[$k] = $row(trim($r['branch']));
    $B[$k]['base'] += (int)$r['n'];
  }
  $q = $pdo->prepare('SELECT d.acc, MAX(d.name) name, SUM(d.value) v, SUM(d.vol) n, MAX(d.new_month) nw, MAX(a.branch) branch
                      FROM crdb_daily d LEFT JOIN agents a ON a.acc = d.acc
                      WHERE d.day = ? GROUP BY d.acc ORDER BY v DESC');
  $q->execute(array($day));
  foreach ($q->fetchAll() as $r) {
    $k = $key($r['branch']);
    if (!isset($B[$k])) $B[$k] = $row(trim((string)$r['branch']));
    $B[$k]['yAgents']++; $B[$k]['yValue'] += (int)$r['v']; $B[$k]['yVol'] += (int)$r['n'];
    if ((int)$r['nw']) { $B[$k]['newCount']++; $B[$k]['newAgents'][] = array('acc' => (string)$r['acc'], 'name' => (string)$r['name'], 'value' => (int)$r['v']); }
  }
  $q = $pdo->prepare('SELECT MAX(a.branch) branch, s.acc, SUM(s.m_value) v
                      FROM crdb_served s LEFT JOIN agents a ON a.acc = s.acc
                      WHERE s.month = ? AND s.m_vol > 0 GROUP BY s.acc');
  $q->execute(array($month));
  foreach ($q->fetchAll() as $r) {
    $k = $key($r['branch']);
    if (!isset($B[$k])) $B[$k] = $row(trim((string)$r['branch']));
    $B[$k]['mAgents']++; $B[$k]['mValue'] += (int)$r['v'];
  }
  $names = array();
  foreach ($pdo->query("SELECT username, name FROM users WHERE role = 'bdo'")->fetchAll() as $r) $names[$r['username']] = (string)$r['name'];
  foreach ($pdo->query('SELECT branch, bdo FROM bdo_branches')->fetchAll() as $r) {
    $k = $key($r['branch']);
    if (isset($B[$k])) { $B[$k]['bdo'] = (string)$r['bdo']; $B[$k]['bdoName'] = $names[$r['bdo']] ?? (string)$r['bdo']; }
  }
  $out = array_values($B);
  usort($out, function ($a, $b) {
    if ($a['branch'] === '' || $b['branch'] === '') return $a['branch'] === '' ? 1 : -1;
    return ($b['yValue'] <=> $a['yValue']) ?: strcmp($a['branch'], $b['branch']);
  });
  return $out;
}

/*
 * TELL EVERY BDO WHAT HIS BRANCHES DID YESTERDAY (v2.2), from the day's CRDB
 * file: agents served, value, txns, the ones served for the first time this
 * month, and where his whole base stands for the month. One message per BDO
 * per day - uploading the same day again replaces it. Returns how many BDOs
 * were told.
 */
/*
 * ================= THE BRANCH SCORECARD =================
 *
 * Every officer who holds a branch, with his round counted off the agent
 * list, his ticks off this month's ledger, his float off the bank's file and
 * his score by the office's own weights.
 *
 * It used to live inside the branch_scorecard endpoint. It is a function
 * because a second caller needs exactly the same figures: the photograph
 * taken at every CRDB upload, which the comparison report is drawn from
 * (v2.5). One definition, so the picture on the wall and the picture it is
 * compared against can never drift apart.
 */
function scorecard_build($u, $month) {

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

  return array('month' => $month, 'monthName' => date('F Y', strtotime($month . '-01')),
               'generated' => date('j M Y, H:i'), 'monthStatus' => month_status($month),
               'officers' => $out, 'totals' => $tot, 'vacant' => $vacant, 'rows' => $rows,
               /* the weights every score on the card was made with */
               'weights' => $ow['weights'], 'weightsFrom' => $ow['from'],
               /* which file the float column was read from */
               'actFromFile' => $actFromFile,
               'floatCrdb' => $crdbFloat ? ($crdbAsOf !== '' ? date('j M Y', strtotime($crdbAsOf)) : '-') : '',
               'floatFrom' => $lu ? array('label' => (string)$lu['label'],
                                          'at' => date('j M Y', strtotime($lu['at'])),
                                          'final' => !empty($lu['final'])) : null);
}

/*
 * THE PHOTOGRAPH, AND THE PAIR TO COMPARE.
 *
 * scorecard_snap_write stores the card as it stands right now under the
 * report day of the file just uploaded - one row per officer, plus the office
 * total as bdo = ''. The same day uploaded again overwrites that day, exactly
 * as the rest of the CRDB tables behave.
 *
 * It must never be able to break an upload: these figures are a by-product of
 * the file, not the file itself, so a failure here is swallowed and the
 * upload stands.
 */
function scorecard_snap_write($u, $day) {
  $month = substr((string)$day, 0, 7);
  try {
    $card = scorecard_build($u, $month);
    $rows = $card['officers'];
    $tot = $card['totals'];
    $tot['bdo'] = ''; $tot['name'] = 'OFFICE'; $tot['branches'] = array();
    $rows[] = $tot;
    $pdo = db();
    $pdo->prepare('DELETE FROM crdb_snap WHERE day = ?')->execute(array($day));
    $ins = $pdo->prepare('INSERT INTO crdb_snap
      (day, bdo, month, name, branches, agents, served, visited, apk, flt,
       accel_target, accel_done, woken, lost, active_now, inactive_now, score)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    foreach ($rows as $o) {
      $ins->execute(array($day, (string)$o['bdo'], $month, (string)$o['name'],
        mb_substr(implode(', ', isset($o['branches']) ? $o['branches'] : array()), 0, 255),
        (int)$o['agents'], (int)$o['served'], (int)$o['visited'], (int)$o['apk'],
        (int)round((float)$o['float']),
        (int)$o['accelTarget'], (int)$o['accelDone'], (int)$o['woken'], (int)$o['lost'],
        (int)$o['activeNow'], (int)$o['inactiveNow'],
        $o['score'] === null ? null : (int)$o['score']));
    }
    return count($rows);
  } catch (Exception $e) {
    return 0;
  }
}

/* The two newest photographs of a month, newest first. The month before may
 * supply the older one, so the comparison still works on the 1st - never the
 * other way round. */
function scorecard_snap_pair($month) {
  $out = array();
  try {
    $days = array();
    $q = db()->prepare('SELECT DISTINCT day FROM crdb_snap WHERE month = ? ORDER BY day DESC LIMIT 2');
    $q->execute(array($month));
    foreach ($q->fetchAll() as $r) $days[] = (string)$r['day'];
    if (count($days) < 2) {
      $p = db()->prepare('SELECT DISTINCT day FROM crdb_snap WHERE month < ? ORDER BY day DESC LIMIT 1');
      $p->execute(array($month));
      foreach ($p->fetchAll() as $r) $days[] = (string)$r['day'];
    }
    foreach ($days as $d) {
      $q = db()->prepare('SELECT * FROM crdb_snap WHERE day = ? ORDER BY bdo');
      $q->execute(array($d));
      $rows = array(); $office = null;
      foreach ($q->fetchAll() as $r) {
        $one = array('bdo' => (string)$r['bdo'], 'name' => (string)$r['name'],
          'branches' => trim((string)$r['branches']) === '' ? array() : explode(', ', (string)$r['branches']),
          'agents' => (int)$r['agents'], 'served' => (int)$r['served'], 'visited' => (int)$r['visited'],
          'apk' => (int)$r['apk'], 'float' => (int)$r['flt'],
          'accelTarget' => (int)$r['accel_target'], 'accelDone' => (int)$r['accel_done'],
          'woken' => (int)$r['woken'], 'lost' => (int)$r['lost'],
          'activeNow' => (int)$r['active_now'], 'inactiveNow' => (int)$r['inactive_now'],
          'score' => $r['score'] === null ? null : (int)$r['score']);
        if ($one['bdo'] === '') $office = $one; else $rows[] = $one;
      }
      $out[] = array('day' => $d, 'dayText' => date('j M Y', strtotime($d)),
                     'officers' => $rows, 'totals' => $office);
    }
  } catch (Exception $e) {
    /* the table is not there yet on a half-applied upgrade */
  }
  return $out;
}

/* ===================== THE DAY, IN SWAHILI =====================
 * The field reads these messages on a phone, in Swahili. An English date in
 * the first line of an otherwise Swahili message reads like a machine. */
function sw_day_label($day) {
  $ts = strtotime((string)$day);
  if (!$ts) return (string)$day;
  $dows = array('Sun' => 'Jumapili', 'Mon' => 'Jumatatu', 'Tue' => 'Jumanne', 'Wed' => 'Jumatano',
                'Thu' => 'Alhamisi', 'Fri' => 'Ijumaa', 'Sat' => 'Jumamosi');
  $mons = array('Jan' => 'Januari', 'Feb' => 'Februari', 'Mar' => 'Machi', 'Apr' => 'Aprili',
                'May' => 'Mei', 'Jun' => 'Juni', 'Jul' => 'Julai', 'Aug' => 'Agosti',
                'Sep' => 'Septemba', 'Oct' => 'Oktoba', 'Nov' => 'Novemba', 'Dec' => 'Desemba');
  $d = date('D', $ts); $m = date('M', $ts);
  return (isset($dows[$d]) ? $dows[$d] : $d) . ' ' . date('j', $ts) . ' ' .
         (isset($mons[$m]) ? $mons[$m] : $m) . ' ' . date('Y', $ts);
}

function tzs($n) { return 'TZS ' . number_format((float)$n); }

/*
 * EVERY TILL OF A MONTH, THE WAY THE CRDB SCREEN COUNTS IT (v2.5).
 *
 * Month-to-date value, volume and agents from the cumulative sheet; the
 * newest day's own figures; the last day the till moved at all and how many
 * days of the month it worked. A till the office has registered but the file
 * never mentions still comes back, with zeros - a till that has gone quiet is
 * the most important row on the page. $names maps a BDO username to his real
 * name; $last is the newest report day of the month ('' when there is none).
 */
function crdb_tills_month($month, $last, $names = array()) {
  $pdo = db();
  $from = $month . '-01'; $to = next_month($month) . '-01';
  $T = array();
  foreach ($pdo->query('SELECT pos, label, bdo, location FROM crdb_tills ORDER BY pos')->fetchAll() as $r) {
    $T[$r['pos']] = array('pos' => $r['pos'], 'label' => $r['label'], 'bdo' => $r['bdo'], 'bdoName' => $names[$r['bdo']] ?? $r['bdo'],
      'location' => $r['location'], 'mValue' => 0, 'mVol' => 0, 'agents' => 0, 'outValue' => 0, 'inValue' => 0,
      'yValue' => 0, 'yVol' => 0, 'yAgents' => 0, 'yNew' => 0, 'lastDay' => '', 'activeDays' => 0);
  }
  $q = $pdo->prepare('SELECT pos, SUM(m_value) mv, SUM(m_vol) mvol, COUNT(DISTINCT acc) n, SUM(out_value) ov, SUM(in_value) iv
                      FROM crdb_served WHERE month = ? GROUP BY pos');
  $q->execute(array($month));
  foreach ($q->fetchAll() as $r) {
    if (!isset($T[$r['pos']])) $T[$r['pos']] = array('pos' => $r['pos'], 'label' => '', 'bdo' => '', 'bdoName' => '', 'location' => '',
      'yValue' => 0, 'yVol' => 0, 'yAgents' => 0, 'yNew' => 0, 'lastDay' => '', 'activeDays' => 0);
    $T[$r['pos']]['mValue'] = (int)$r['mv']; $T[$r['pos']]['mVol'] = (int)$r['mvol']; $T[$r['pos']]['agents'] = (int)$r['n'];
    $T[$r['pos']]['outValue'] = (int)$r['ov']; $T[$r['pos']]['inValue'] = (int)$r['iv'];
  }
  if ((string)$last !== '') {
    /* the day's own figures, and how many of those agents the day was their
     * FIRST of the month - new_month is decided when the file is read, by the
     * same rule the officers' morning message already uses: everything he has
     * done this month, he did on this day. */
    $q = $pdo->prepare('SELECT pos, SUM(value) v, SUM(vol) n, COUNT(DISTINCT acc) a,
                               COUNT(DISTINCT CASE WHEN new_month = 1 THEN acc END) nw
                        FROM crdb_daily WHERE day = ? GROUP BY pos');
    $q->execute(array($last));
    foreach ($q->fetchAll() as $r) if (isset($T[$r['pos']])) {
      $T[$r['pos']]['yValue'] = (int)$r['v']; $T[$r['pos']]['yVol'] = (int)$r['n'];
      $T[$r['pos']]['yAgents'] = (int)$r['a']; $T[$r['pos']]['yNew'] = (int)$r['nw'];
    }
  }
  $q = $pdo->prepare('SELECT pos, MAX(day) d, COUNT(DISTINCT CASE WHEN day >= ? AND day < ? THEN day END) n FROM crdb_daily GROUP BY pos');
  $q->execute(array($from, $to));
  foreach ($q->fetchAll() as $r) if (isset($T[$r['pos']])) { $T[$r['pos']]['lastDay'] = (string)$r['d']; $T[$r['pos']]['activeDays'] = (int)$r['n']; }
  foreach ($T as $p => $x) {
    foreach (array('mValue', 'mVol', 'agents', 'outValue', 'inValue', 'yNew') as $k) if (!isset($T[$p][$k])) $T[$p][$k] = 0;
  }
  return $T;
}

function crdb_notify_bdos($day) {
  $per = array();
  foreach (crdb_branch_day($day) as $br) {
    if ($br['bdo'] === '') continue;
    $per[$br['bdo']][] = $br;
  }
  if (!$per) return 0;
  $tag = 'RIPOTI YA JANA - ' . sw_day_label($day) . ' (CRDB)';
  $del = db()->prepare("DELETE FROM messages WHERE from_user = 'system' AND kind = 'crdb' AND to_user = ? AND body LIKE ?");
  $ins = db()->prepare("INSERT INTO messages (from_user, to_user, kind, body) VALUES ('system', ?, 'crdb', ?)");
  $told = 0;
  foreach ($per as $bdo => $rows) {
    $yA = 0; $yV = 0; $yN = 0; $base = 0; $mA = 0; $mV = 0; $new = array();
    foreach ($rows as $r) {
      $yA += $r['yAgents']; $yV += $r['yValue']; $yN += $r['yVol'];
      $base += $r['base']; $mA += $r['mAgents']; $mV += $r['mValue'];
      foreach ($r['newAgents'] as $x) $new[] = $x;
    }
    $L = array($tag, '');
    $L[] = $yA
      ? '• Mawakala waliohudumiwa jana: ' . $yA . ' - ' . tzs($yV) . ' (miamala ' . $yN . ')'
      : '• Jana hakuna wakala aliyehudumiwa katika matawi yako.';
    if ($yA && count($rows) > 1) {
      foreach ($rows as $r) {
        if (!$r['yAgents']) continue;
        $L[] = '   - ' . $r['branch'] . ': ' . $r['yAgents'] . ' - ' . tzs($r['yValue']);
      }
    }
    if (count($new)) {
      /* his whole round in one list, the biggest serve first - the day is
       * ordered by value inside each branch, not across them */
      usort($new, function ($a, $b) { return (int)$b['value'] <=> (int)$a['value']; });
      $L[] = '• Mawakala wapya mwezi huu: ' . count($new);
      foreach (array_slice($new, 0, 8) as $x) $L[] = '   - ' . $x['name'] . ' - ' . tzs($x['value']);
      if (count($new) > 8) $L[] = '   - na wengine ' . (count($new) - 8);
    } else {
      $L[] = '• Mawakala wapya mwezi huu: hakuna';
    }
    $L[] = '• Mwezi hadi sasa: ' . $mA . ' kati ya ' . $base .
           ($base ? ' (' . round($mA / $base * 100) . '%)' : '') . ' - ' . tzs($mV);
    $L[] = '• Bado hawajahudumiwa: ' . max(0, $base - $mA);
    $del->execute(array($bdo, $tag . '%'));
    $ins->execute(array($bdo, mb_substr(implode("\n", $L), 0, 3000)));
    $told++;
  }
  return $told;
}

/*
 * THE NEW AGENT IS EVERYBODY'S NEWS (v2.5).
 *
 * An agent the bank's file shows transacting for the FIRST time this month is
 * the one thing in the daily file that is unambiguously new work, so it goes
 * to EVERY officer, not only to the man whose branch it was: a BDO who sees
 * three branches next to his waking up knows what is possible on his own
 * streets, and the man who did it is named.
 *
 * Nothing is sent on a day with no new agent - a daily "nobody" message is
 * how people learn to ignore their inbox. His own round's figures are in the
 * message above this one, which he gets either way.
 */
function crdb_new_agents_broadcast($day) {
  $groups = array(); $total = 0; $value = 0;
  foreach (crdb_branch_day($day) as $r) {
    if (!count($r['newAgents'])) continue;
    $groups[] = $r;
    $total += count($r['newAgents']);
    foreach ($r['newAgents'] as $x) $value += (int)$x['value'];
  }
  if (!$total) return 0;
  $tag = 'WAKALA WAPYA WALIOHUDUMIWA - ' . sw_day_label($day) . ' (CRDB)';
  $L = array($tag, '', 'Hawa hawakuwa wamehudumiwa mwezi huu. Jana wamehudumiwa kwa mara ya kwanza:', '');
  foreach (array_slice($groups, 0, 15) as $r) {
    $who = $r['bdoName'] !== '' ? $r['bdoName'] : ($r['bdo'] !== '' ? $r['bdo'] : 'hana BDO');
    $br = $r['branch'] !== '' ? $r['branch'] : 'Tawi haijulikani';
    $L[] = '• ' . $br . ' (' . $who . '): ' . count($r['newAgents']);
    foreach (array_slice($r['newAgents'], 0, 5) as $x) $L[] = '   - ' . $x['name'] . ' - ' . tzs($x['value']);
    if (count($r['newAgents']) > 5) $L[] = '   - na wengine ' . (count($r['newAgents']) - 5);
  }
  if (count($groups) > 15) $L[] = '• na matawi mengine ' . (count($groups) - 15);
  $L[] = '';
  $L[] = 'Jumla: ' . $total . ' mawakala wapya, ' . tzs($value) . '.';
  $body = mb_substr(implode("\n", $L), 0, 4000);
  $del = db()->prepare("DELETE FROM messages WHERE from_user = 'system' AND kind = 'crdb' AND to_user = ? AND body LIKE ?");
  $ins = db()->prepare("INSERT INTO messages (from_user, to_user, kind, body) VALUES ('system', ?, 'crdb', ?)");
  $told = 0;
  foreach (db()->query("SELECT username FROM users WHERE role = 'bdo' AND active = 1")->fetchAll() as $r) {
    $del->execute(array($r['username'], $tag . '%'));
    $ins->execute(array($r['username'], $body));
    $told++;
  }
  return $told;
}

/* the month has a CRDB daily file - its float is then the bank's (v2.3) */
function crdb_has_month($month) {
  static $c = array();
  if (!isset($c[$month])) {
    try {
      $q = db()->prepare('SELECT 1 FROM crdb_days WHERE month = ? LIMIT 1');
      $q->execute(array($month));
      $c[$month] = (bool)$q->fetch();
    } catch (Exception $e) { $c[$month] = false; }
  }
  return $c[$month];
}

/* ---------- months ---------- */

function next_month($ym) {
  $y = (int)substr($ym, 0, 4); $m = (int)substr($ym, 5, 2);
  $m++; if ($m > 12) { $m = 1; $y++; }
  return sprintf('%04d-%02d', $y, $m);
}
function prev_month($ym) {
  $y = (int)substr($ym, 0, 4); $m = (int)substr($ym, 5, 2);
  $m--; if ($m < 1) { $m = 12; $y--; }
  return sprintf('%04d-%02d', $y, $m);
}
function open_month() {
  maybe_roll_month();
  $r = db()->query("SELECT month FROM months WHERE status='OPEN' ORDER BY month DESC LIMIT 1")->fetch();
  if ($r) return $r['month'];
  $cur = date('Y-m');
  db()->prepare('INSERT IGNORE INTO months (month, status) VALUES (?, "OPEN")')->execute(array($cur));
  return $cur;
}

/*
 * THE MONTH TURNS ITSELF OVER (EAT).
 *
 * On the 1st the team must start clean: every agent reads 0 on every KPI. That
 * falls out for free because the ledger, the history and the flags are all
 * keyed by month - what was missing was anybody OPENING the new month, so the
 * app sat on the old one until the OM remembered to press a button.
 *
 * COUNTERS reset; a BDO's ROSTER and an agent's STATE do not. His agents are
 * carried by ensure_base_carry() and activeness is carried below, so he opens
 * the 1st with his own round in front of him at zero KPIs.
 *
 * The month that just ended goes to AWAITING, not CLOSED: its final performance
 * file has not arrived yet, and the OM still has to upload it and settle the
 * final achievement and commission. AWAITING months stay fully uploadable.
 *
 * There is no cron on shared hosting, so this runs lazily on the first request
 * of the new month. A one-shot marker row claims the work, so of two requests
 * arriving together only one performs the roll.
 */
/*
 * RECOVER FIELD WORK THAT WAS FILED UNDER THE WRONG MONTH.
 *
 * Before the month rolled itself over, the app stayed on whatever month was
 * last opened by hand. So a BDO working on the 1st and 2nd had every tap
 * stamped with the OLD month, because kpi_mark files against open_month(). His
 * live feed still showed the taps (that reads by DATE), but his served count,
 * his base and the agent list all read empty - to him his work had vanished.
 *
 * Nothing was ever deleted. The `at` timestamp records the moment the tap
 * actually happened, so it - not the month column - is the truth, and the rows
 * are re-filed into the month their own timestamp names. A tap can only ever be
 * filed against the open month, so a mismatch is by definition a misfile and
 * never a deliberate back-date.
 *
 * Collisions are skipped rather than forced: if the agent already holds that
 * KPI in the correct month, the older credit stands and the stray row is left
 * alone for the OM to see.
 */
function repair_misfiled_marks($cur) {
  $lock = db()->prepare('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)');
  $lock->execute(array('repairmarks_' . $cur, date('Y-m-d H:i:s')));
  if ($lock->rowCount() !== 1) return;

  $moved = 0; $clashed = 0;
  $q = db()->query("SELECT id, DATE_FORMAT(at, '%Y-%m') AS real_month
                    FROM agent_month_kpi
                    WHERE source = 'bdo' AND at IS NOT NULL
                      AND month <> DATE_FORMAT(at, '%Y-%m')");
  $upd = db()->prepare('UPDATE agent_month_kpi SET month = ? WHERE id = ?');
  foreach ($q->fetchAll() as $r) {
    try { $upd->execute(array($r['real_month'], (int)$r['id'])); $moved++; }
    catch (Exception $e) { $clashed++; }      /* already credited that month */
  }

  /* the serve rows and the typed reports carry the same stamp problem */
  $s = db()->prepare("UPDATE service_history SET month = SUBSTRING(date, 1, 7)
                      WHERE source = 'bdo' AND date <> '' AND month <> SUBSTRING(date, 1, 7)");
  $s->execute();
  $svc = $s->rowCount();
  $d = db()->prepare("UPDATE daily_reports SET month = SUBSTRING(report_date, 1, 7)
                      WHERE report_date <> '' AND month <> SUBSTRING(report_date, 1, 7)");
  $d->execute();
  $rep = $d->rowCount();

  /* put every recovered agent back into the BDO base of the right month */
  db()->exec("INSERT IGNORE INTO base (month, bdo, agent_id, kind)
              SELECT month, bdo, agent_id, 'uploaded' FROM agent_month_kpi
              WHERE source = 'bdo' AND kpi = 'served' AND bdo NOT IN ('partners','unassigned')");

  $note = date('Y-m-d H:i') . ' - re-filed by timestamp: ' . $moved . ' KPI marks, ' . $svc .
          ' serve rows, ' . $rep . ' daily reports' .
          ($clashed ? ', ' . $clashed . ' skipped (already credited that month)' : '');
  setting_set('lastrepair_note', $note);
  if ($moved || $svc || $rep || $clashed) {
    db()->prepare('INSERT INTO audit (user_id, action, detail) VALUES (NULL, "repair_misfiled", ?)')
        ->execute(array($note));
  }
}

/*
 * A BDO'S ROSTER FOLLOWS HIM INTO THE NEW MONTH.
 *
 * KPI counters reset - his agents do not. The men he served last month are the
 * men he works first this month, so they are seeded into the new month's base
 * as PRIORITY. Without this he opened the 1st looking at an empty list with
 * nothing to work from and had to rediscover his own round on the Agents tab.
 *
 * Deliberately separate from the rollover and guarded by its own marker: a
 * month that already rolled under an older build still gets its carry the next
 * time anybody opens the app, instead of staying empty until the month ends.
 */
/*
 * WHO HOLDS THIS AGENT THIS MONTH - one officer, and only one.
 *
 * A field serve is the strongest claim there is: the man went to the door,
 * captured the location and took the receipt. So an uploaded file may never
 * take an agent away from the officer who served him. Anything else yields -
 * a placeholder holder ('unassigned', 'partners'), or a holder who was given
 * the agent on paper but has not actually served him.
 *
 * Returns true when the owner changed.
 */
/*
 * HOW MUCH PROOF THIS OFFICER OWES - his own rule, or the office's.
 *
 * "Everyone attaches a photo" is a blunt instrument. One officer has been
 * caught claiming work he did not do and should have to prove every serve;
 * another has never been questioned and is only slowed down by it. So the rule
 * can be set on the man. An empty override means FOLLOW THE OFFICE, which is
 * what every officer starts as and what clearing an override returns him to.
 *
 * $which is 'serve' or 'wake'.
 */
/*
 * May this officer take an agent the file credits to the PARTNER?
 *
 * No, unless the OM has said so for him by name. There is deliberately no
 * office-wide switch: turning it on for everybody would be the free-for-all
 * that v1.56.0 removed, only harder to notice.
 */
function partner_claim_allowed($username) {
  $username = trim((string)$username);
  if ($username === '') return false;
  static $cache = array();
  if (isset($cache[$username])) return $cache[$username];
  $ok = false;
  try {
    $q = db()->prepare('SELECT partner_claim v FROM users WHERE username = ?');
    $q->execute(array($username));
    if ($r = $q->fetch()) $ok = (trim((string)$r['v']) === 'allow');
  } catch (Exception $e) { /* column not migrated yet - the OM keeps it */ }
  $cache[$username] = $ok;
  return $ok;
}

function receipt_rule_for($username, $which) {
  $office = $which === 'wake' ? setting_get('wake_receipt', 'photo')
                              : setting_get('serve_receipt', 'optional');
  $valid  = $which === 'wake' ? array('photo', 'photo_or_note')
                              : array('required', 'optional');
  $username = trim((string)$username);
  if ($username === '') return $office;
  static $cache = array();
  $key = $username . '|' . $which;
  if (isset($cache[$key])) return $cache[$key];
  $col = $which === 'wake' ? 'wake_receipt' : 'serve_receipt';
  $own = '';
  try {
    $q = db()->prepare("SELECT $col v FROM users WHERE username = ?");
    $q->execute(array($username));
    if ($r = $q->fetch()) $own = trim((string)$r['v']);
  } catch (Exception $e) { /* column not migrated yet - office rule stands */ }
  $cache[$key] = in_array($own, $valid, true) ? $own : $office;
  return $cache[$key];
}

/*
 * ===================== THE BRANCH IS THE ROUND =====================
 *
 * The office assigns branches to officers. Everything else follows: who is
 * in a man's round, whose serving counts, whose visits, whose float.
 *
 * A branch with no officer assigned is left exactly as it was, so the change
 * can be made one branch at a time. That is also why nothing here throws when
 * the table is missing - a half-applied upgrade must not take the app down.
 */
function branch_owner_map() {
  static $map = null;
  if ($map !== null) return $map;
  $map = array();
  try {
    foreach (db()->query('SELECT branch, bdo FROM bdo_branches')->fetchAll() as $r) {
      $k = strtolower(trim((string)$r['branch']));
      if ($k !== '') $map[$k] = $r['bdo'];
    }
  } catch (Exception $e) { /* not migrated yet - nobody owns a branch */ }
  return $map;
}
function branch_owner($branch) {
  $m = branch_owner_map();
  $k = strtolower(trim((string)$branch));
  return isset($m[$k]) ? $m[$k] : '';
}
function branch_owner_of_agent($agentId) {
  $q = db()->prepare('SELECT branch FROM agents WHERE id = ?');
  $q->execute(array((int)$agentId));
  $r = $q->fetch();
  return $r ? branch_owner($r['branch']) : '';
}

/*
 * ===================== WHAT PERFORMANCE COUNTS, FROM OCTOBER 2026 =====================
 *
 * Three rules arrived together and share one start month, so September and
 * everything before it keeps the numbers it was scored with:
 *
 *   - Stations the office no longer works (MANYARA) are not read at all: not
 *     uploaded, not in anybody's round, not in any office or officer total.
 *   - An officer who holds branches is scored on every agent in them - a KPI
 *     done on his branch agent counts for him whoever ticked it.
 *   - His targets are fixed from his branch agent list when the month's base
 *     file is uploaded; the OM sets the weights.
 */
define('PERF_RULES_FROM', '2026-10');
function perf_rules_on($month) { return (string)$month >= PERF_RULES_FROM; }

/* Stations not read for performance in $month. Upper case, as uploads store
 * them. A setting rather than code, so another station can be added later. */
function perf_excluded_stations($month) {
  if (!perf_rules_on($month)) return array();
  $out = array();
  foreach (explode(',', setting_get('excluded_stations', 'MANYARA')) as $s) {
    $s = strtoupper(trim($s));
    if ($s !== '') $out[] = $s;
  }
  return $out;
}
/* " AND <alias>.station is not an excluded one" - inline literals, so no extra
 * placeholders to thread through. NULL passes: a LEFT JOIN that found no agent
 * has no station to exclude. */
function perf_station_sql($alias, $month) {
  $ex = perf_excluded_stations($month);
  if (!count($ex)) return '';
  $q = array();
  foreach ($ex as $s) $q[] = db()->quote($s);
  return " AND ($alias.station IS NULL OR UPPER(TRIM($alias.station)) NOT IN (" . implode(',', $q) . "))";
}

/* A list of station names with the ones no longer worked taken out - for
 * every picker, so they are never offered. */
function perf_stations_filter($list, $month) {
  $ex = perf_excluded_stations($month);
  if (!count($ex)) return array_values($list);
  $out = array();
  foreach ($list as $s) { if (!in_array(strtoupper(trim((string)$s)), $ex, true)) $out[] = $s; }
  return $out;
}

function bdo_branch_list($bdo) {
  static $cache = array();
  if (isset($cache[$bdo])) return $cache[$bdo];
  $out = array();
  try {
    $q = db()->prepare('SELECT branch FROM bdo_branches WHERE bdo = ? ORDER BY branch');
    $q->execute(array($bdo));
    foreach ($q->fetchAll() as $r) $out[] = $r['branch'];
  } catch (Exception $e) { /* not migrated */ }
  $cache[$bdo] = $out;
  return $out;
}

/*
 * AN OFFICER'S ACTUALS, READ OFF HIS BRANCHES.
 *
 * Every agent in the branches he holds counts, whoever did the work: a KPI the
 * performance file credits to his branch agent, a colleague's tick, the
 * partner's serve - it is all done on his streets, and his streets are what he
 * is measured on. A claim under an open flag is left out when $unflagged, as
 * the personal-credit rule always did.
 *
 * Returns null for an officer who holds no branch (he keeps the old rule) or a
 * month before PERF_RULES_FROM.
 */
function branch_actuals($month, $bdo, $unflagged) {
  if (!perf_rules_on($month)) return null;
  if (!count(bdo_branch_list($bdo))) return null;
  $ex = perf_station_sql('a', $month);
  $fl = $unflagged ? ' AND NOT EXISTS (SELECT 1 FROM flags f WHERE f.month = k.month AND f.agent_id = k.agent_id
                                         AND f.bdo = k.bdo AND f.kpi = k.kpi)' : '';
  $k = array('served' => 0, 'visit' => 0, 'apk' => 0, 'active' => 0);
  $q = db()->prepare("SELECT k.kpi, COUNT(DISTINCT k.agent_id) n
                      FROM agent_month_kpi k
                      JOIN agents a ON a.id = k.agent_id
                      JOIN bdo_branches bb ON bb.branch = a.branch AND bb.bdo = ?
                      WHERE k.month = ?$ex$fl
                      GROUP BY k.kpi");
  $q->execute(array($bdo, $month));
  foreach ($q->fetchAll() as $r) $k[$r['kpi']] = (int)$r['n'];

  /* APK is his branch agents' updates and nothing else - a count he typed
   * into his daily report does not score */

  /* FLOAT: his branch agents' month-to-date float in the bank's CRDB daily
   * file (v2.3); a month with no CRDB file falls back to the performance file */
  $k['float'] = 0;
  $lu = latest_perf_upload($month);
  if (crdb_has_month($month)) {
    $f = db()->prepare("SELECT COALESCE(SUM(s.m_value),0) f
                        FROM crdb_served s
                        JOIN agents a ON a.acc = s.acc
                        JOIN bdo_branches bb ON bb.branch = a.branch AND bb.bdo = ?
                        WHERE s.month = ?$ex");
    $f->execute(array($bdo, $month));
    $k['float'] = (float)$f->fetch()['f'];
  } elseif ($lu) {
    $f = db()->prepare("SELECT COALESCE(SUM(s.float_served),0) f
                        FROM service_history s
                        JOIN agents a ON a.id = s.agent_id
                        JOIN bdo_branches bb ON bb.branch = a.branch AND bb.bdo = ?
                        WHERE s.upload_id = ?$ex");
    $f->execute(array($bdo, (int)$lu['id']));
    $k['float'] = (float)$f->fetch()['f'];
  }

  $iq = db()->prepare("SELECT a.id FROM agents a JOIN bdo_branches bb ON bb.branch = a.branch AND bb.bdo = ?
                       WHERE 1$ex");
  $iq->execute(array($bdo));
  $ids = array();
  foreach ($iq->fetchAll() as $r) $ids[] = (int)$r['id'];
  $k['accel'] = 0;
  foreach (accel_map($month, $ids) as $x) { if ($x['done']) $k['accel']++; }
  $k['base'] = count($ids);
  return $k;
}

/*
 * HIS TARGETS ARE HIS BRANCH LIST AT THE START OF THE MONTH.
 *
 * Run when the month's base (fixed) file is uploaded. For every officer who
 * holds a branch, the targets are counted off the agents in his branches at
 * that moment and then stay put for the month - an agent who joins later does
 * not move the line he is measured against. The OM no longer types how many
 * he must serve; he sets how much each KPI weighs.
 *
 *   serving, visits   every agent in his branches
 *   activeness        the ones the base file has INACTIVE - those to wake
 *   apk               the ones not on the required APK version
 *   accel             the ones the file gave a Withdraw Target
 *   base_start        the size of his list - growth counts from here
 *
 * Float and the base-growth ceiling are amounts, not agents, so the OM still
 * types those. Weights are never touched here.
 */
function fix_bdo_targets_from_base($month) {
  if (!perf_rules_on($month)) return null;
  $ex = perf_station_sql('a', $month);
  $req = setting_get('apk_required_version', '2.0');
  $q = db()->prepare("SELECT bb.bdo, a.act_current, a.apk_version, a.apk_month, a.wd_target_base, a.wd_target_month
                      FROM agents a JOIN bdo_branches bb ON bb.branch = a.branch
                      WHERE 1$ex");
  $q->execute();
  $per = array();
  foreach (db()->query('SELECT DISTINCT bdo FROM bdo_branches')->fetchAll() as $r) {
    $per[$r['bdo']] = array('n' => 0, 'inactive' => 0, 'apk' => 0, 'accel' => 0);
  }
  foreach ($q->fetchAll() as $r) {
    $p = &$per[$r['bdo']];
    $p['n']++;
    if (strtoupper((string)$r['act_current']) === 'INACTIVE') $p['inactive']++;
    $ver = (string)$r['apk_month'] === $month ? (string)$r['apk_version'] : '';
    if (!apk_is_yes($ver, $req)) $p['apk']++;
    if ((string)$r['wd_target_month'] === $month && (int)$r['wd_target_base'] > 0) $p['accel']++;
    unset($p);
  }
  $up = db()->prepare('INSERT INTO bdo_targets (month, bdo, serving_target, visits_target, activeness_target, apk_target,
                         accel_target, base_start)
                       VALUES (?,?,?,?,?,?,?,?)
                       ON DUPLICATE KEY UPDATE serving_target=VALUES(serving_target), visits_target=VALUES(visits_target),
                         activeness_target=VALUES(activeness_target), apk_target=VALUES(apk_target),
                         accel_target=VALUES(accel_target), base_start=VALUES(base_start)');
  foreach ($per as $bdo => $p) {
    $up->execute(array($month, $bdo, $p['n'], $p['n'], $p['inactive'], $p['apk'], $p['accel'], $p['n']));
  }
  setting_set('tgfixed_' . $month, json_encode(array('at' => date('j M Y, H:i'), 'bdos' => count($per))));
  return $per;
}
/*
 * WHICH FLOAT COUNTS: THE CURRENT PERFORMANCE FILE.
 *
 * A BDO's float is the sum of the float served that the month's current
 * performance file reports for the agents in his branches - the file the
 * office actually holds, nothing typed and nothing added up across weeks.
 * "Current" is the one ticked as the final file if there is one, otherwise
 * the most recent performance upload for the month. Erase it and the one
 * before it takes over.
 *
 * The report card and its workbook both read this one file, agent by agent,
 * so the BDO's total on the picture, his line in the Summary and the sum of
 * his agents' Float Served column are the same number.
 */
function latest_perf_upload($month) {
  static $cache = array();
  if (array_key_exists($month, $cache)) return $cache[$month];
  $r = null;
  try {
    $q = db()->prepare("SELECT id, label, at, final FROM uploads WHERE month = ? AND kind = 'performance'
                        ORDER BY final DESC, id DESC LIMIT 1");
    $q->execute(array($month));
    $r = $q->fetch() ?: null;
  } catch (Exception $e) {
    /* v32 not applied yet - no final tick to prefer */
    try {
      $q = db()->prepare("SELECT id, label, at FROM uploads WHERE month = ? AND kind = 'performance' ORDER BY id DESC LIMIT 1");
      $q->execute(array($month));
      $r = $q->fetch() ?: null;
    } catch (Exception $e2) { $r = null; }
  }
  $cache[$month] = $r;
  return $r;
}

/* The targets the base file sets - counted off his agents, never typed. */
function auto_target_cols() { return array('serving', 'visits', 'activeness', 'apk', 'accel'); }
/* When this month's targets were fixed from the base file, or null. */
function targets_fixed_info($month) {
  $v = setting_get('tgfixed_' . $month, '');
  if ($v === '') return null;
  $j = json_decode($v, true);
  return is_array($j) ? $j : null;
}

/*
 * MAKE THE MONTH'S ROUNDS MATCH THE BRANCHES.
 *
 * Two statements, in this order. The DELETE removes a row only where the
 * agent's branch HAS an owner and that owner is somebody else - a leftover
 * from the old serving-wins model. An agent in an unassigned branch keeps
 * whoever held him, which is what lets the office move one branch at a time.
 *
 * The INSERT is IGNORE, so it never disturbs a row that is already right.
 * Written as 'priority' because to the officer it IS his standing round, and
 * My Agent Base already knows how to show that.
 *
 * Called when a month opens, after an upload brings new agents in, and the
 * moment the OM changes an assignment - never on an ordinary page load, which
 * would be two writes on every request for nothing.
 */
function sync_branch_base($month) {
  try {
    /*
     * EXACT MEMBERSHIP: his base is his branches and nothing else.
     *
     * The old delete only moved an agent whose branch belongs to SOMEBODY ELSE.
     * An agent with no branch at all, or one in a branch nobody holds, stayed in
     * whichever base an upload or a serving credit had put him in - so a round
     * was "his branches PLUS strays", and the strays counted in his denominator.
     *
     * Only officers who actually hold a branch are touched. Before the OM has
     * assigned any, this would otherwise empty every round in the office.
     *
     * AND HIS BRANCH AGENTS ARE HIS, WHOEVER SERVED THEM.
     *
     * The second half of the WHERE: an agent whose branch has an officer is
     * taken out of anybody else's round - including an officer who holds no
     * branch, and the partners/unassigned rows. The base allows one owner per
     * agent per month, so while a serving credit or last month's carry kept
     * an Arusha agent under somebody else, the INSERT IGNORE below could not
     * give him to the Arusha officer: his list showed the agent (it reads the
     * branch directly) but his weekly target, base count and ranking - which
     * read this table - did not count him.
     */
    /* ...and nobody's round holds an agent of a station no longer worked */
    $exQ = array();
    foreach (perf_excluded_stations($month) as $xs) $exQ[] = db()->quote($xs);
    $exDel = count($exQ) ? ' OR UPPER(TRIM(a.station)) IN (' . implode(',', $exQ) . ')' : '';
    /* A BRANCH OF A STATION NO LONGER WORKED BELONGS TO NOBODY. Its agents
     * are all in that station, so the assignment is taken off the officer -
     * otherwise its name sits beside him on every screen and report. A branch
     * with any agent of a station still worked is left alone. */
    if (count($exQ)) {
      $exIn = implode(',', $exQ);
      $gone = db()->prepare("DELETE bb FROM bdo_branches bb
                             WHERE EXISTS (SELECT 1 FROM agents a WHERE a.branch = bb.branch
                                             AND UPPER(TRIM(a.station)) IN ($exIn))
                               AND NOT EXISTS (SELECT 1 FROM agents a2 WHERE a2.branch = bb.branch
                                                 AND UPPER(TRIM(a2.station)) NOT IN ($exIn))");
      $gone->execute();
      if ($gone->rowCount()) {
        db()->prepare('INSERT INTO audit (user_id, action, detail) VALUES (NULL, "branch_unassign", ?)')
            ->execute(array($gone->rowCount() . ' branch assignments removed - station no longer worked'));
      }
    }
    $del = db()->prepare('DELETE b FROM base b
                          JOIN agents a ON a.id = b.agent_id
                          WHERE b.month = ?
                            AND ((EXISTS (SELECT 1 FROM bdo_branches x WHERE x.bdo = b.bdo)
                                  AND NOT EXISTS (SELECT 1 FROM bdo_branches bb
                                                  WHERE bb.bdo = b.bdo AND bb.branch = a.branch))
                                 OR EXISTS (SELECT 1 FROM bdo_branches o
                                            WHERE o.branch = a.branch AND o.bdo <> b.bdo)' . $exDel . ')');
    $del->execute(array($month));
    $moved = $del->rowCount();
    $ins = db()->prepare("INSERT IGNORE INTO base (month, bdo, agent_id, kind)
                          SELECT ?, bb.bdo, a.id, 'priority'
                          FROM agents a JOIN bdo_branches bb ON bb.branch = a.branch
                          WHERE 1" . perf_station_sql('a', $month));
    $ins->execute(array($month));
    return array('added' => $ins->rowCount(), 'moved' => $moved);
  } catch (Exception $e) { return array('added' => 0, 'moved' => 0); }
}

/*
 * HOW FAR HE HAS GOT, AND HOW MUCH IS STILL IN FRONT OF HIM.
 *
 * The nine numbers on his dashboard, all read off the agents in his round:
 *
 *   base                      how many agents his branches hold
 *   active / inactive         as the last performance file read them
 *   served / not served       served by ANYBODY this month - him, a colleague
 *                             or the partner - because what he needs to see is
 *                             the work left on his streets, not his own tally.
 *                             His SCORE still counts only his own marks.
 *   visited / not visited     same rule
 *   accel done / still short  acceleration is all-or-nothing per agent, and
 *                             only agents the file gave a withdraw target are
 *                             in play at all. An agent the file says nothing
 *                             about is in neither number - otherwise the
 *                             counter reads 3 of 400 in a month where only 12
 *                             agents were ever asked for anything.
 */
/*
 * WHICH BRANCH A FIELD RECRUIT LANDS IN.
 *
 * The branch decides whose round an agent is in, so an officer who typed a
 * branch that is not his would add the man to the system and never see him
 * again. Blank means his own first branch. A branch he does not hold is
 * refused, naming the ones he does. An officer holding no branch keeps
 * whatever he typed - there is nothing yet to contradict him.
 */
function branch_for_recruit($user, $branch) {
  $q = db()->prepare('SELECT branch FROM bdo_branches WHERE bdo = ?');
  $q->execute(array(strtolower((string)$user['username'])));
  $mine = array();
  foreach ($q->fetchAll() as $r) $mine[] = $r['branch'];
  if (!count($mine)) return $branch;
  if ($branch === '') return $mine[0];
  if (!in_array($branch, $mine, true)) {
    fail('You hold ' . implode(', ', $mine) . ' - an agent you put in another branch would leave your round. Use one of yours.');
  }
  return $branch;
}

/*
 * TRANSACTION ACCELERATION, PER AGENT: what he is asked to do, what he has
 * done, and what is left - for the agents in $ids, this month.
 *
 * ACHIEVED MEANS HIS WITHDRAW TRANSACTIONS >= HIS WITHDRAW TARGET, as the
 * month's CURRENT performance file reports them (latest_perf_upload() - the
 * same file float is read from). Nothing from an earlier file is carried:
 * an agent the current file gives no target is not achieved, whatever a
 * previous week said, so the count is exactly what the office can see in
 * the file it holds. Until a performance file has given him a target, the
 * fixed (monthly database) file's target stands with nothing done against
 * it - that file reports no transactions.
 *
 * Only agents with a target are returned. An agent nobody asked for anything
 * is not short of anything.
 */
function accel_map($month, $ids) {
  $out = array();
  /* $ids === null means every agent - a whole-office report would otherwise
   * send thousands of placeholders */
  $all = ($ids === null);
  if (!$all && !count($ids)) return $out;
  $ids = $all ? array() : array_values($ids);
  $in = $all ? '' : ' AND agent_id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')';
  $inA = $all ? '' : ' AND id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')';
  try {
    $lu = latest_perf_upload($month);
    $q = db()->prepare("SELECT s.agent_id, s.wd_target t, s.wd_txn x
                        FROM service_history s
                        JOIN (SELECT agent_id, MAX(id) mid FROM service_history
                              WHERE upload_id = ? AND wd_target > 0$in
                              GROUP BY agent_id) m ON m.mid = s.id");
    $q->execute(array_merge(array($lu ? (int)$lu['id'] : 0), $ids));
    foreach ($q->fetchAll() as $r) {
      if ((int)$r['t'] > 0) $out[(int)$r['agent_id']] = array('t' => (int)$r['t'], 'x' => (int)$r['x'], 'src' => 'performance');
    }
  } catch (Exception $e) { /* no history yet */ }
  try {
    $q = db()->prepare("SELECT id, wd_target_base t FROM agents
                        WHERE wd_target_month = ? AND wd_target_base > 0$inA");
    $q->execute(array_merge(array($month), $ids));
    foreach ($q->fetchAll() as $r) {
      $id = (int)$r['id'];
      if (!isset($out[$id])) $out[$id] = array('t' => (int)$r['t'], 'x' => 0, 'src' => 'fixed');
    }
  } catch (Exception $e) { /* v31 not applied yet */ }
  foreach ($out as $id => $a) {
    $out[$id] = array('target' => $a['t'], 'txn' => $a['x'],
                      'left' => max(0, $a['t'] - $a['x']), 'done' => $a['x'] >= $a['t'],
                      'source' => $a['src']);
  }
  return $out;
}

/*
 * THE ACCELERATION RACE (v1.97).
 *
 * The OM opens it; while it is open an officer can tick an agent he believes
 * has reached his withdraw target, and the whole team watches the count on
 * the dashboard. A tick is a claim and nothing more: the score still reads
 * acceleration off the performance file alone, and the next file checks
 * every tick (accel_claims_verify) so the board shows which ones held.
 */
function accel_claims_open() { return setting_get('accel_claims_open', '0') === '1'; }

/* agent id => his tick this month, for the lists */
function accel_claim_map($month, $ids) {
  $out = array();
  if (!count($ids)) return $out;
  try {
    $ids = array_values($ids);
    $in = implode(',', array_fill(0, count($ids), '?'));
    $q = db()->prepare("SELECT agent_id, bdo, at, status, target, txn FROM accel_claims WHERE month = ? AND agent_id IN ($in)");
    $q->execute(array_merge(array($month), $ids));
    foreach ($q->fetchAll() as $r) {
      $out[(int)$r['agent_id']] = array('by' => $r['bdo'], 'at' => substr((string)$r['at'], 0, 16),
                                        'status' => (string)$r['status'], 'target' => (int)$r['target'], 'txn' => (int)$r['txn']);
    }
  } catch (Exception $e) { /* v36 not applied yet */ }
  return $out;
}

/*
 * EVERY TICK OF THE MONTH AGAINST THE FILE JUST UPLOADED.
 *
 * confirmed - the file gives him a target and his transactions reach it
 * short     - the file gives him a target he has not reached yet
 * nofile    - the file does not list him with a target at all
 *
 * All of the month's ticks are read again, not only the new ones: the file
 * is month-to-date, so its word is the latest word on every agent.
 */
function accel_claims_verify($month, $uploadId) {
  $out = array('confirmed' => 0, 'short' => 0, 'nofile' => 0);
  try {
    $file = array();
    $fq = db()->prepare('SELECT agent_id, wd_target, wd_txn FROM service_history WHERE upload_id = ? AND wd_target > 0 ORDER BY id');
    $fq->execute(array((int)$uploadId));
    foreach ($fq->fetchAll() as $r) $file[(int)$r['agent_id']] = array((int)$r['wd_target'], (int)$r['wd_txn']);
    $cq = db()->prepare('SELECT id, agent_id FROM accel_claims WHERE month = ?');
    $cq->execute(array($month));
    $setFile = db()->prepare('UPDATE accel_claims SET status = ?, target = ?, txn = ?, checked_upload = ?, checked_at = NOW() WHERE id = ?');
    $setNone = db()->prepare("UPDATE accel_claims SET status = 'nofile', checked_upload = ?, checked_at = NOW() WHERE id = ?");
    foreach ($cq->fetchAll() as $c) {
      $aid = (int)$c['agent_id'];
      if (isset($file[$aid])) {
        $st = $file[$aid][1] >= $file[$aid][0] ? 'confirmed' : 'short';
        $setFile->execute(array($st, $file[$aid][0], $file[$aid][1], (int)$uploadId, (int)$c['id']));
      } else {
        $st = 'nofile';
        $setNone->execute(array((int)$uploadId, (int)$c['id']));
      }
      $out[$st]++;
    }
  } catch (Exception $e) { /* v36 not applied yet */ }
  return $out;
}

/*
 * HIS ROUND, DECIDED IN ONE PLACE.
 *
 * HIS ROUND IS HIS BRANCHES - nothing else. The branch is the operating model,
 * so one thing decides membership: the agent's branch is assigned to him. What
 * used to be added on top - every agent he served this month that had a
 * location captured, plus whatever an upload had filed under him - put agents
 * from other men's streets in his round and counted them in his denominator.
 *
 * An officer who holds NO branch keeps the old composition, or his screens
 * would go blank on him before the OM has assigned anything.
 *
 * This used to be written out inside the My Agents endpoint. My Visits asks
 * the same question - which agents am I measured on? - and a second copy of
 * the rule is a second answer waiting to drift, which would have the two
 * screens disagreeing about what 100% even means.
 */
function bdo_round($month, $bdo) {
  $brQ = db()->prepare('SELECT branch FROM bdo_branches WHERE bdo = ?');
  $brQ->execute(array($bdo));
  $branches = array();
  foreach ($brQ->fetchAll() as $r) $branches[] = $r['branch'];
  $ids = array();
  if (count($branches)) {
    $bin = implode(',', array_fill(0, count($branches), '?'));
    $aq = db()->prepare("SELECT id FROM agents WHERE branch IN ($bin)" . perf_station_sql('agents', $month));
    $aq->execute($branches);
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
    $bq = db()->prepare('SELECT agent_id FROM base WHERE month = ? AND bdo = ?');
    $bq->execute(array($month, $bdo));
    foreach ($bq->fetchAll() as $r) $ids[] = (int)$r['agent_id'];
  }
  return array('branches' => $branches, 'ids' => array_values(array_unique($ids)));
}

function base_progress($month, $ids) {
  $out = array('base' => count($ids), 'active' => 0, 'inactive' => 0, 'nostatus' => 0,
               'served' => 0, 'visited' => 0, 'accelTarget' => 0, 'accelDone' => 0);
  if (!count($ids)) return $out;
  $in = implode(',', array_fill(0, count($ids), '?'));
  try {
    $q = db()->prepare("SELECT act_current c, COUNT(*) n FROM agents WHERE id IN ($in) GROUP BY act_current");
    $q->execute($ids);
    foreach ($q->fetchAll() as $r) {
      if ($r['c'] === 'ACTIVE') $out['active'] = (int)$r['n'];
      elseif ($r['c'] === 'INACTIVE') $out['inactive'] = (int)$r['n'];
    }
    /* a blank in the file is no status, not a dormant agent (v1.95) */
    $out['nostatus'] = max(0, $out['base'] - $out['active'] - $out['inactive']);
    $q = db()->prepare("SELECT kpi, COUNT(DISTINCT agent_id) n FROM agent_month_kpi
                        WHERE month = ? AND kpi IN ('served','visit') AND agent_id IN ($in)
                        GROUP BY kpi");
    $q->execute(array_merge(array($month), $ids));
    foreach ($q->fetchAll() as $r) {
      if ($r['kpi'] === 'served') $out['served'] = (int)$r['n'];
      elseif ($r['kpi'] === 'visit') $out['visited'] = (int)$r['n'];
    }
    /* same per-agent reading the list shows, so card and list agree */
    foreach (accel_map($month, $ids) as $a) {
      $out['accelTarget']++;
      if ($a['done']) $out['accelDone']++;
    }
  } catch (Exception $e) { /* a counter strip must never take his dashboard down */ }
  return $out;
}

/*
 * WHAT HIS BRANCHES PUT INTO THE SUPER-AGENT COMMISSION.
 *
 * Shown to a field officer only, and only once the OFFICE as a whole has
 * cleared 50% for the month. Below that the office is not in a position to
 * celebrate anybody's share, and a percentage handed out in a bad month reads
 * as the app telling him the month went well when it did not.
 *
 * His share is his branches' agents as a percentage of the whole commission
 * file - not of his own targets - because the question he is asking is how
 * much of the money the office earned came off his own streets.
 */
function branch_share_for($user, $month) {
  if (!can($user, 'mybase', 'e')) return null;
  try {
    $oa = office_attainment($month);
    $ach = isset($oa['achievement']) ? $oa['achievement'] : null;
    if ($ach === null || (float)$ach < 50) return null;
    $tq = db()->prepare('SELECT COALESCE(SUM(sa_commission),0) c FROM commission_rows WHERE month = ?');
    $tq->execute(array($month));
    $total = (float)$tq->fetch()['c'];
    if ($total <= 0) return null;
    $mq = db()->prepare('SELECT COALESCE(SUM(cr.sa_commission),0) c
                         FROM commission_rows cr
                         JOIN agents a ON a.acc = cr.acc
                         JOIN bdo_branches bb ON bb.branch = a.branch
                         WHERE cr.month = ? AND bb.bdo = ?');
    $mq->execute(array($month, $user['username']));
    $mine = (float)$mq->fetch()['c'];
    $bq = db()->prepare('SELECT branch FROM bdo_branches WHERE bdo = ? ORDER BY branch');
    $bq->execute(array($user['username']));
    $branches = array();
    foreach ($bq->fetchAll() as $r) $branches[] = $r['branch'];
    return array('month' => $month, 'achievement' => (int)$ach,
                 'pct' => $total > 0 ? round($mine / $total * 100, 1) : 0,
                 'mine' => $mine, 'total' => $total, 'branches' => $branches);
  } catch (Exception $e) { return null; }
}

/* argument order follows the table itself: month, bdo, agent, kind */
function base_assign($month, $bdo, $agentId, $kind) {
  $agentId = (int)$agentId;
  if ($agentId <= 0 || trim((string)$bdo) === '') return false;
  static $look = null, $del = null, $ins = null, $loc = null;
  if ($look === null) {
    $loc = db()->prepare('SELECT physical_location FROM agents WHERE id = ?');
    $look = db()->prepare("SELECT b.bdo,
                             EXISTS(SELECT 1 FROM agent_month_kpi k
                                    WHERE k.month = b.month AND k.agent_id = b.agent_id
                                      AND k.kpi = 'served' AND k.bdo = b.bdo AND k.source = 'bdo') srv
                           FROM base b WHERE b.month = ? AND b.agent_id = ?");
    $del = db()->prepare('DELETE FROM base WHERE month = ? AND agent_id = ?');
    $ins = db()->prepare('INSERT IGNORE INTO base (month, bdo, agent_id, kind) VALUES (?,?,?,?)');
  }
  /* NO LOCATION, NOT HIS AGENT.
   * A round is the list of doors this officer can walk to. An agent nobody has
   * pinned to a place cannot be one of them - he is a name on a spreadsheet,
   * not a call the officer can make - so he stays unclaimed until somebody
   * goes out, finds him and captures where he is. */
  $loc->execute(array($agentId));
  $where = $loc->fetch();
  if (!$where || trim((string)$where['physical_location']) === '') return false;

  $look->execute(array($month, $agentId));
  $cur = $look->fetch();
  if ($cur) {
    if ($cur['bdo'] === $bdo) return false;      /* already his */
    if ((int)$cur['srv'] === 1) return false;    /* he served him - hands off */
    $del->execute(array($month, $agentId));
  }
  $ins->execute(array($month, $bdo, $agentId, $kind));
  return true;
}

function ensure_base_carry($cur) {
  $lock = db()->prepare('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)');
  $lock->execute(array('basecarry_' . $cur, date('Y-m-d H:i:s')));
  if ($lock->rowCount() !== 1) return;          /* already carried for this month */

  $y = (int)substr($cur, 0, 4); $m = (int)substr($cur, 5, 2);
  $m--; if ($m < 1) { $m = 12; $y--; }
  $prev = sprintf('%04d-%02d', $y, $m);

  /* Whoever he served last month becomes his priority round this month - but
   * only the ones whose physical location is known. An agent with no place
   * pinned to him is not a door anybody can walk to, so he is not a round. */
  $ins = db()->prepare("INSERT IGNORE INTO base (month, bdo, agent_id, kind)
                        SELECT ?, k.bdo, k.agent_id, 'priority'
                        FROM agent_month_kpi k
                        JOIN agents a ON a.id = k.agent_id
                        WHERE k.month = ? AND k.kpi = 'served'
                          AND k.bdo NOT IN ('partners','unassigned')
                          AND TRIM(a.physical_location) <> ''");
  $ins->execute(array($cur, $prev));
  $n = $ins->rowCount();
  db()->prepare('INSERT INTO audit (user_id, action, detail) VALUES (NULL, "base_carry", ?)')
      ->execute(array($prev . ' -> ' . $cur . ': ' . $n . ' agents carried into their BDO base'));
}

/*
 * THE ROUND IS EVERYTHING HE HOLDS, NOT JUST WHAT HE SERVED LAST MONTH.
 *
 * ensure_base_carry() above carries forward only the agents an officer SERVED
 * last month. On its own that made the base a rolling one-month window, rebuilt
 * from scratch every 1st: a man who had built a round of 300 over half a year
 * and served 150 of them in August opened September holding 150. The other 150
 * did not go to anybody else - they simply stopped being counted as his. And
 * because his round is the denominator of his weekly serving percentage and
 * the floor his base growth is measured from, a shrinking round quietly paid
 * him for recovering agents he already had.
 *
 * So every agent carries to his MOST RECENT owner, across ALL months - the
 * base becomes every agent the officer has ever held, joined up. Runs after
 * ensure_base_carry(), with INSERT IGNORE, so where somebody SERVED an agent
 * last month that officer keeps him: serving still decides who owns a door.
 *
 * Two ways out, and only two:
 *   - another officer serves him - kpi_mark moves him on the spot;
 *   - he is marked WON'T RETURN - a man who said 'delete me' is not a door
 *     anybody should be sent to, and carrying him for ever would inflate
 *     every round with people who have gone.
 *
 * Its own lock, separate from the served carry, so that it runs for a month
 * whose served carry has already happened - which is how the month this
 * shipped in gets repaired rather than waiting for the next one.
 */
function ensure_base_join($cur) {
  $lock = db()->prepare('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)');
  $lock->execute(array('basejoin_' . $cur, date('Y-m-d H:i:s')));
  if ($lock->rowCount() !== 1) return;          /* already joined for this month */

  /* each agent's last known owner, from the latest month before this one */
  $ins = db()->prepare("INSERT IGNORE INTO base (month, bdo, agent_id, kind)
                        SELECT ?, b.bdo, b.agent_id, 'priority'
                        FROM base b
                        JOIN (SELECT agent_id, MAX(month) m FROM base
                              WHERE month < ? GROUP BY agent_id) last
                          ON last.agent_id = b.agent_id AND last.m = b.month
                        JOIN agents a ON a.id = b.agent_id
                        LEFT JOIN wont_return w ON w.agent_id = b.agent_id
                        WHERE w.agent_id IS NULL
                          AND b.bdo NOT IN ('partners','unassigned')
                          AND TRIM(a.physical_location) <> ''");
  $ins->execute(array($cur, $cur));
  $n = $ins->rowCount();
  db()->prepare('INSERT INTO audit (user_id, action, detail) VALUES (NULL, "base_join", ?)')
      ->execute(array($cur . ': ' . $n . ' agents joined back into the round they were last held in'));
}

/*
 * THE TARGETS COME WITH THE MONTH.
 *
 * The base carried, activeness carried, the round carried - but the TARGETS did
 * not. So on the 1st the office and every officer woke up with no target at
 * all, and a weighted average has no meaning without a denominator: the team
 * went out and served, every tap was recorded, and the score stayed blank
 * because there was nothing to weigh it against. It read as "the app is not
 * counting my work", when the truth was "nobody has said what the work is
 * measured against this month".
 *
 * Last month's targets are the sensible default - a monthly target rarely
 * changes shape - so they are copied forward and the OM edits them if they
 * have. Copied ONLY when the new month has none of its own, so this can never
 * overwrite targets somebody has already typed.
 */
function ensure_targets_carry($cur) {
  $lock = db()->prepare('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)');
  $lock->execute(array('tgcarry_' . $cur, date('Y-m-d H:i:s')));
  if ($lock->rowCount() !== 1) return;          /* already carried for this month */

  /* the most recent month that actually HAS targets - not merely the previous
   * one, so a gap month cannot break the chain */
  $pq = db()->prepare('SELECT month FROM targets WHERE month < ? ORDER BY month DESC LIMIT 1');
  $pq->execute(array($cur));
  $prevOffice = ($r = $pq->fetch()) ? $r['month'] : '';

  $n1 = 0;
  if ($prevOffice !== '') {
    $has = db()->prepare('SELECT COUNT(*) c FROM targets WHERE month = ?');
    $has->execute(array($cur));
    if (!(int)$has->fetch()['c']) {
      $ins = db()->prepare('INSERT IGNORE INTO targets
              (month, station, serving_target, float_target, visits_target, apk_target, activeness_target, withdraw_target,
               serving_w, float_w, visits_w, apk_w, activeness_w, withdraw_w)
              SELECT ?, station, serving_target, float_target, visits_target, apk_target, activeness_target, withdraw_target,
                     serving_w, float_w, visits_w, apk_w, activeness_w, withdraw_w
              FROM targets WHERE month = ?');
      $ins->execute(array($cur, $prevOffice));
      $n1 = $ins->rowCount();
    }
  }

  $pq2 = db()->prepare('SELECT month FROM bdo_targets WHERE month < ? ORDER BY month DESC LIMIT 1');
  $pq2->execute(array($cur));
  $prevBdo = ($r2 = $pq2->fetch()) ? $r2['month'] : '';

  $n2 = 0;
  if ($prevBdo !== '') {
    $has2 = db()->prepare('SELECT COUNT(*) c FROM bdo_targets WHERE month = ?');
    $has2->execute(array($cur));
    if (!(int)$has2->fetch()['c']) {
      $ins2 = db()->prepare('INSERT IGNORE INTO bdo_targets
              (month, bdo, serving_target, float_target, visits_target, apk_target, activeness_target,
               serving_w, float_w, visits_w, apk_w, activeness_w)
              SELECT ?, bdo, serving_target, float_target, visits_target, apk_target, activeness_target,
                     serving_w, float_w, visits_w, apk_w, activeness_w
              FROM bdo_targets WHERE month = ?');
      $ins2->execute(array($cur, $prevBdo));
      $n2 = $ins2->rowCount();
    }
  }

  if ($n1 || $n2) {
    db()->prepare('INSERT INTO audit (user_id, action, detail) VALUES (NULL, "targets_carry", ?)')
        ->execute(array($cur . ': ' . $n1 . ' office target rows from ' . $prevOffice .
                        ', ' . $n2 . ' officer targets from ' . $prevBdo));
  }
}

function maybe_roll_month() {
  static $checked = false;
  if ($checked) return;
  $checked = true;

  $cur = date('Y-m');
  $r = db()->query("SELECT month FROM months WHERE status='OPEN' ORDER BY month DESC LIMIT 1")->fetch();
  /* Already on this month - but it may have been opened by an older build that
   * did not carry the bases, so make sure that has happened before leaving. */
  if (!$r || $r['month'] >= $cur) {
    repair_misfiled_marks($cur); ensure_base_carry($cur); ensure_base_join($cur); ensure_targets_carry($cur);
    /* A month already open when a rule about rounds ships is re-synced once,
     * so the fix does not wait for the next upload or assignment: v1.80.0
     * handed branch agents back to the branch's officer, v1.83.0 takes the
     * stations no longer worked out of every round. */
    $once = db()->prepare('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)');
    $once->execute(array('branchsync189_' . $cur, date('Y-m-d H:i:s')));
    if ($once->rowCount() === 1) sync_branch_base($cur);
    return;
  }
  $ended = $r['month'];

  $lock = db()->prepare('INSERT IGNORE INTO app_settings (name, value) VALUES (?, ?)');
  $lock->execute(array('rolled_' . $cur, date('Y-m-d H:i:s')));
  if ($lock->rowCount() !== 1) return;         /* another request is doing it */

  /* everything still open and older than today becomes AWAITING its final file */
  db()->prepare('UPDATE months SET status = "AWAITING" WHERE status = "OPEN" AND month < ?')->execute(array($cur));
  db()->prepare('INSERT INTO months (month, status) VALUES (?, "OPEN")
                 ON DUPLICATE KEY UPDATE status = "OPEN"')->execute(array($cur));

  /*
   * ACTIVENESS CARRIES ACROSS THE BOUNDARY.
   *
   * KPI counters reset - that is the point of a new month - but an agent's
   * STATE is not a counter. Someone woken in the month that just ended (by a
   * BDO's tap or by the office file) is an ACTIVE agent on the 1st; only the
   * ones who finished the month still dormant belong on the "wake up" list.
   * Without this the stamp still pointed at the old month, so every agent read
   * blank and the whole base turned up as needing a wake.
   *
   * The status the agent ENDED on becomes both his standing now and his
   * "previous month" reading, which is what the Inactive panel and the
   * waked/slept deviation compare against. The first performance file of the
   * new month overwrites all three from its own current/previous columns and
   * takes over as the base for the rest of the month.
   */
  db()->prepare('UPDATE agents SET act_prev = act_current, act_month = ?
                 WHERE act_current <> "" AND act_month <> ?')->execute(array($cur, $cur));

  repair_misfiled_marks($cur);
  month_start_messages($ended, $cur);
  ensure_base_carry($cur);
  ensure_base_join($cur);
  sync_branch_base($cur);
  ensure_targets_carry($cur);

  /* user_id NULL: nobody pressed anything, the calendar did it */
  db()->prepare('INSERT INTO audit (user_id, action, detail) VALUES (NULL, "month_auto_roll", ?)')
      ->execute(array($ended . ' -> AWAITING, ' . $cur . ' opened automatically'));
}

/*
 * First morning of the month: tell every BDO which HIGH EARNERS he served last
 * month so he re-serves them in week one. Only lists A-D - the money bands the
 * OM asked to chase - and names a few accounts before falling back to counts,
 * because a message is 500 characters and a wall of numbers is not read.
 */
function month_start_messages($ended, $cur) {
  $bands = he_band_map();
  if (!$bands) return;                          /* no high-earner list uploaded */

  $q = db()->prepare("SELECT k.bdo, a.acc, a.name
                      FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                      WHERE k.month = ? AND k.kpi = 'served'
                        AND k.bdo NOT IN ('partners','unassigned')
                      ORDER BY k.bdo, a.name");
  $q->execute(array($ended));

  $perBdo = array();
  foreach ($q->fetchAll() as $row) {
    $b = isset($bands[$row['acc']]) ? $bands[$row['acc']] : 'F';
    if (!in_array($b, array('A', 'B', 'C', 'D'), true)) continue;
    if (!isset($perBdo[$row['bdo']])) $perBdo[$row['bdo']] = array('A' => array(), 'B' => array(), 'C' => array(), 'D' => array());
    $perBdo[$row['bdo']][$b][] = $row['acc'];
  }
  if (!$perBdo) return;

  $ins = db()->prepare('INSERT INTO messages (from_user, to_user, kind, body) VALUES ("system", ?, "", ?)');
  foreach ($perBdo as $bdo => $byBand) {
    $total = 0; $parts = array();
    foreach (array('A', 'B', 'C', 'D') as $b) {
      $n = count($byBand[$b]);
      if (!$n) continue;
      $total += $n;
      $show = array_slice($byBand[$b], 0, 3);
      $parts[] = 'LIST ' . $b . ': ' . $n . ' (' . implode(', ', $show) . ($n > count($show) ? ', +' . ($n - count($show)) . ' more' : '') . ')';
    }
    if (!$total) continue;
    $body = 'NEW MONTH ' . $cur . '. Last month you served ' . $total . ' high earners on lists A-D. '
          . 'Serve them again in the FIRST WEEK so they are not lost: ' . implode(' | ', $parts)
          . '. Open My Agent Base to work through them.';
    $ins->execute(array($bdo, mb_substr($body, 0, 500)));
  }
}
function month_status($ym) {
  $st = db()->prepare('SELECT status FROM months WHERE month = ?');
  $st->execute(array($ym));
  $r = $st->fetch();
  return $r ? $r['status'] : null;
}

/* ---------- spreadsheet row normalizers (rows come as JSON from the browser) ---------- */

function norm_key($k) { return preg_replace('/[^a-z0-9]/', '', strtolower((string)$k)); }
function row_index($row) {
  $idx = array();
  foreach ($row as $k => $v) $idx[norm_key($k)] = $v;
  return $idx;
}
function pick($idx, $names) {
  foreach ($names as $n) {
    $k = norm_key($n);
    if (isset($idx[$k]) && trim((string)$idx[$k]) !== '') return $idx[$k];
  }
  return '';
}
function yesno($v) {
  $s = strtolower(trim((string)$v));
  return in_array($s, array('yes','y','true','1','served'), true) ? 'YES' : 'NO';
}
function served_status($v) {
  $s = preg_replace('/[^a-z]/', '', strtolower((string)$v));
  return in_array($s, array('served','yes','active','done'), true) ? 'SERVED' : 'NOT_SERVED';
}
function num($v) {
  $n = preg_replace('/[^0-9.\-]/', '', (string)$v);
  return $n === '' ? 0 : (float)$n;
}

/*
 * A DATE OUT OF A SPREADSHEET. Excel hands a date over as a number of days
 * since 1899-12-30 when the cell is a real date, and as whatever the typist
 * wrote when it is text. Both arrive here; both come out as Y-m-d, and
 * anything unreadable comes out empty rather than as a wrong day.
 */
function excel_ymd($v) {
  if ($v === null) return '';
  if (is_numeric($v)) {
    $n = (float)$v;
    if ($n < 20000 || $n > 80000) return '';          /* not a date: 1954..2119 */
    $ts = ($n - 25569) * 86400;                       /* 25569 = 1970-01-01 */
    return gmdate('Y-m-d', (int)round($ts));
  }
  $t = trim((string)$v);
  if ($t === '') return '';
  if (preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $t, $m)) return $m[1] . '-' . $m[2] . '-' . $m[3];
  $t = str_replace('/', '-', $t);
  /* 03-11-2026 is the THIRD OF NOVEMBER - that is how a date is written here.
   * strtotime() would read it the American way the moment there is a slash in
   * it, so this one case is taken apart by hand and never guessed. */
  if (preg_match('/^(\d{1,2})-(\d{1,2})-(\d{4})$/', $t, $m)) {
    $d = (int)$m[1]; $mo = (int)$m[2]; $y = (int)$m[3];
    return checkdate($mo, $d, $y) ? sprintf('%04d-%02d-%02d', $y, $mo, $d) : '';
  }
  $ts = strtotime($t);                    /* 3-Nov-2026, 3 November 2026, ... */
  if ($ts === false) return '';
  $y = (int)date('Y', $ts);
  return ($y < 2000 || $y > 2100) ? '' : date('Y-m-d', $ts);
}

function parse_weekly_row($row, $month = '') {
  $idx = row_index($row);
  $acc = trim((string)pick($idx, array('AGENT ACC','Agent Account','account','accountnumber','acc','agentacc')));
  if ($acc === '') return null;
  $served = served_status(pick($idx, kpi_cols_for($month, 'serving',
            array('Served Status','Serving Status','served','servedstatus','servingstatus','status'))));
  /* " Servicing " is the float column; it only counts when the agent is SERVED. */
  $float = num(pick($idx, kpi_cols_for($month, 'float', array('Servicing','Float Served','float','floatserved','serving'))));
  if ($served !== 'SERVED') $float = 0;
  return array(
    'acc' => $acc,
    'name' => trim((string)pick($idx, array('AgentName','Agent Name','name'))),
    'phone' => trim((string)pick($idx, array('Phone','phonenumber','mobile','simu'))),
    'branch' => trim((string)pick($idx, array('BranchName','Branch','tawi'))),
    'float' => $float,
    'visit' => yesno(pick($idx, kpi_cols_for($month, 'visits',
              array('Agent visit','Agent Visit','Agent Visits','visit','odk','agentvisitodk')))),
    'apk_raw' => (function () use ($row, $month, $idx) {
      $named = trim((string)pick($idx, kpi_cols_for($month, 'apk', array())));
      if ($named !== '') return $named;          /* the OM named the column outright */
      $c = pick_kpi_cols($row, $month, 'apk'); return $c['cur'];
    })(),
    'apk_prev_raw' => (function () use ($row, $month) { $c = pick_kpi_cols($row, $month, 'apk'); return $c['prev']; })(),
    'activeness' => (function () use ($row, $month, $idx) {
      $named = trim((string)pick($idx, kpi_cols_for($month, 'activeness', array())));
      if ($named !== '') return $named;
      $c = pick_kpi_cols($row, $month, 'activ'); return $c['cur'];
    })(),
    'activeness_prev' => (function () use ($row, $month) { $c = pick_kpi_cols($row, $month, 'activ'); return $c['prev']; })(),
    'sa' => num(pick($idx, array('SA Commission','sacommission','commission'))),
    'served' => $served,
    'withdraw' => num(pick($idx, kpi_cols_for($month, 'withdraw', array('Withdraw Volume','withdrawvolume')))),
    /* TRANSACTION ACCELERATION. His own target and what he actually did.
     * Both are read as plain numbers, because the achievement is a
     * comparison and not a label: the file's own 'Withdraw Status' column
     * says '1 - 20%' or '0%', which is a band and cannot tell 34 of 35
     * from 1 of 35. The numbers can. */
    'wd_target' => num(pick($idx, kpi_cols_for($month, 'accel',
                      array('Withdraw Target','withdrawtarget','Withdraw target')))),
    'wd_txn' => num(pick($idx, kpi_cols_for($month, 'accel_txn',
                   array('Withdraw transactions','Withdraw Transactions','withdrawtransactions','Withdraw transaction')))),
    'campaign' => mb_substr(trim((string)pick($idx, array('Campaign status','Campaign Status','campaignstatus','campaign'))), 0, 32),
    /* What the campaign pays him if he finishes. The app invents no bonus:
     * this is the office's own column, and a file without it leaves the
     * figure where it was (v2.6). */
    'bonus' => num(pick($idx, array('Bonus','BONUS','Bonus (TSHS)','Bonus (TZS)','bonustshs','bonustzs',
                                    'Expected Bonus','expectedbonus','Bonus Amount','bonusamount','bonus'))),
    /* The last day the agent actually transacted. The bank's daily files only
     * reach back to the day CRDB Daily went live, so where the office's own
     * file carries this column it is the better answer (v2.6). */
    'last_txn' => excel_ymd(pick($idx, array('Last Transaction Date','LAST TNX DATE','Last Tnx Date','lasttransactiondate',
                                             'lasttxndate','Last Txn Date','Last Transaction','lasttransaction',
                                             'Last Trx Date','lasttrxdate','lasttnxdate'))),
    'location' => trim((string)pick($idx, array('Physical Location','location','shop','sehemu'))),
    'partner' => yesno(pick($idx, array('Partner','partnerserved','ispartner'))) === 'YES' ? 1 : 0,
    'bdo' => trim((string)pick($idx, array('BDO','Officer','Assigned BDO','bdoname','fieldofficer','bdoassigned'))),
    /* The region IS the SA station - read it from that column only. A stray
     * "Region"/"Mkoa" column in some files carried a different geography and
     * quietly overrode the station whenever SA STATION was blank. */
    'station' => strtoupper(trim((string)pick($idx, array('SA STATION','SA Station','Station','StationName','kituo')))),
    /* Whatever else this month is measuring. The built-in KPIs above keep
     * their own hand-tuned reading (month-suffixed APK columns, float that
     * only counts when SERVED); a custom KPI is read straight off the column
     * the OM named, the way he said to read it. */
    'custom' => kpi_custom_row($row, $month),
  );
}

/* Every custom KPI in force this month, read out of one spreadsheet row. */
function kpi_custom_row($row, $month) {
  if ((string)$month === '') return array();
  $cfg = kpi_config($month);
  if (empty($cfg['custom'])) return array();
  $req = setting_get('apk_required_version', '2.0');
  $out = array();
  foreach ($cfg['custom'] as $key => $def) {
    if (empty($def['on']) || trim((string)$def['cols']) === '') continue;
    $out[$key] = kpi_value($row, $def, $req);
  }
  return $out;
}

/*
 * APK columns hold a version number (e.g. 1.8, 2.0), not YES/NO. An agent
 * counts as "APK updated" ONLY when he runs at least the REQUIRED version the
 * OM has set (setting apk_required_version, e.g. 2.0 - older 1.8/1.6 do not
 * count). Plain YES/NO text files still work.
 */
function apk_is_yes($raw, $requiredVersion) {
  $s = strtolower(trim((string)$raw));
  if ($s === '') return false;
  if (in_array($s, array('yes','y','true','updated'), true)) return true;
  if (in_array($s, array('no','n','false'), true)) return false;
  $v = num($raw);
  $req = (float)$requiredVersion;
  return $req > 0 && $v > 0 && ($v + 0.0001) >= $req;
}

/* Normalize an activeness cell: ' Active ' -> ACTIVE, 'Inactive' -> INACTIVE. */
function act_norm($s) {
  /* letters only, so "In-active", "Not Active" and "NON_ACTIVE" read the same
   * as "Inactive" - any of them used to come back blank */
  $s = preg_replace('/[^a-z]/', '', strtolower(trim((string)$s)));
  if ($s === '') return '';
  if (strpos($s, 'inact') === 0 || strpos($s, 'dormant') === 0 ||
      strpos($s, 'notact') === 0 || strpos($s, 'nonact') === 0) return 'INACTIVE';
  if (strpos($s, 'activ') === 0) return 'ACTIVE';
  return '';
}

/*
 * AN AGENT'S STATUS WITHOUT A BDO'S WAKE (v1.95).
 *
 * Waking sets him ACTIVE on the spot. When the wake is taken away - reversed,
 * or cleared because the performance file does not show it - he goes back to
 * what the office last said about him this month: the latest file row, then
 * the base file, then the status the month opened with. It used to be
 * INACTIVE whatever he had been, so an agent the file had left blank came
 * back from a reversed wake as dormant. No status stays no status.
 */
function act_status_before_wake($agentId, $month) {
  $q = db()->prepare("SELECT activeness FROM service_history
                      WHERE agent_id = ? AND month = ? AND source <> 'bdo' ORDER BY id DESC LIMIT 1");
  $q->execute(array((int)$agentId, $month));
  if ($r = $q->fetch()) return act_norm($r['activeness']);
  $q = db()->prepare('SELECT act_base, act_base_month, act_prev FROM agents WHERE id = ?');
  $q->execute(array((int)$agentId));
  $a = $q->fetch();
  if (!$a) return '';
  if ((string)$a['act_base_month'] === $month && (string)$a['act_base'] !== '') return strtoupper((string)$a['act_base']);
  /* what the month opened with - he was not ACTIVE, or he could not have been woken */
  return strtoupper((string)$a['act_prev']) === 'INACTIVE' ? 'INACTIVE' : '';
}

/* Detect which calendar month (1-12) a header refers to, else 0. */
function month_in_header($nk) {
  $names = array('january','february','march','april','may','june','july','august','september','october','november','december');
  for ($i = 0; $i < 12; $i++) { if (strpos($nk, $names[$i]) !== false) return $i + 1; }
  for ($i = 0; $i < 12; $i++) { if (strpos($nk, substr($names[$i], 0, 3)) !== false) return $i + 1; }
  return 0;
}

/*
 * For KPIs that carry one month-suffixed column per period (Activeness_status_May
 * / _July, APK June / July), return the CURRENT and PREVIOUS values robustly:
 * order the matching columns by the month named in their header; current = the
 * column matching the working month, else the latest; previous = the one before.
 * This is correct even when the working month has no column in the file.
 */
function pick_kpi_cols($row, $month, $needle) {
  $cols = array();
  foreach ($row as $k => $v) {
    $nk = norm_key($k);
    if (strpos($nk, $needle) === false) continue;
    $cols[] = array('m' => month_in_header($nk), 'v' => trim((string)$v));
  }
  if (!count($cols)) return array('cur' => '', 'prev' => '');
  usort($cols, function ($a, $b) { return $a['m'] - $b['m']; });
  $curNum = (int)substr((string)$month, 5, 2);
  $curIdx = -1;
  for ($i = 0; $i < count($cols); $i++) { if ($cols[$i]['m'] === $curNum) $curIdx = $i; }
  if ($curIdx < 0) $curIdx = count($cols) - 1;
  return array('cur' => $cols[$curIdx]['v'], 'prev' => $curIdx > 0 ? $cols[$curIdx - 1]['v'] : '');
}

function parse_commission_row($row) {
  $idx = row_index($row);
  $sa = pick($idx, array('SA Commission','sacommission','commission','sacomm'));
  $sv = pick($idx, array('Served Status','served','servedstatus','status'));
  if ($sa === '' && $sv === '') return null;
  return array(
    'acc' => trim((string)pick($idx, array('Agent Account','account','acc'))),
    'name' => trim((string)pick($idx, array('Agent Name','name','agent'))),
    'sa' => num($sa),
    'served' => served_status($sv),
    /* Same rule as the performance file: the SA STATION column IS the region. */
    'station' => strtoupper(trim((string)pick($idx, array('SA STATION','SA Station','Station','StationName','kituo')))),
  );
}

/* ---------- KPI actuals + weighted BDO scoring ---------- */

/*
 * OFFICE actuals for a month: taken straight from the latest uploaded
 * performance Excel (snapshot saved at upload time) - NOT from BDO manual
 * marks, which only count in each BDO's personal score. Activeness is the
 * NET movement: (inactive -> active) MINUS (active -> inactive).
 * Falls back to the ledger for months with no upload yet.
 */
/*
 * The month's office actuals. Pass a station to read THAT region alone - the
 * per-station breakdown is written into the snapshot by every upload, so
 * Target Attainment can answer for Arusha instead of rolling every region
 * together. An unknown station reads as zeros, never as the office total.
 */
function month_actuals($month, $station = '') {
  $snap = setting_get('month_stats_' . $month, '');
  if ($snap !== '') {
    $s = json_decode($snap, true);
    if (is_array($s)) {
      $per = isset($s['_stations']) && is_array($s['_stations']) ? $s['_stations'] : array();
      if ($station !== '') {
        $s = isset($per[$station]) ? $per[$station] : array();
      } elseif (count(perf_excluded_stations($month)) && count($per)) {
        /* "all stations" means every station still worked: rebuild the total
         * from the per-station breakdown, leaving the excluded ones out */
        $ex = perf_excluded_stations($month);
        $sum = array('custom' => array());
        foreach ($per as $stName => $vals) {
          if (in_array(strtoupper((string)$stName), $ex, true) || !is_array($vals)) continue;
          foreach ($vals as $kk => $vv) {
            if ($kk === 'custom' && is_array($vv)) {
              foreach ($vv as $ck => $cv) $sum['custom'][$ck] = (isset($sum['custom'][$ck]) ? $sum['custom'][$ck] : 0) + $cv;
            } elseif (is_numeric($vv)) {
              $sum[$kk] = (isset($sum[$kk]) ? $sum[$kk] : 0) + $vv;
            }
          }
        }
        $s = $sum;
      }
      $custom = (isset($s['custom']) && is_array($s['custom'])) ? $s['custom'] : array();
      /*
       * AND THE BANK'S OWN SERVES ON TOP (v2.8). The file's photograph is left
       * exactly as it was taken; the agents CRDB's daily file shows transacting,
       * whom this file does not already count, are ADDED. The two files are a
       * union - a serve the bank saw is never deleted by the week's paperwork.
       */
      $bank = crdb_served_extra($month);
      $addServed = $station !== ''
        ? (int)(isset($bank['stations'][$station]) ? $bank['stations'][$station] : 0)
        : (int)$bank['total'];
      $fileServed = (int)($s['serving'] ?? 0);
      return array(
        'custom' => $custom,
        'served' => $fileServed + $addServed,
        /* the split, so the screen can SAY which file each serve came from */
        'servedFile' => $fileServed,
        'servedBank' => $addServed,
        'servedUnlisted' => (int)$bank['unlisted'],
        'float' => (float)($s['float'] ?? 0),
        'visit' => (int)($s['visits'] ?? 0),
        'apk' => (int)($s['apk'] ?? 0),
        'active' => (int)($s['net_active'] ?? 0),
        'waked' => (int)($s['waked'] ?? 0),
        'lost' => (int)($s['lost'] ?? 0),
        'withdraw' => (float)($s['withdraw'] ?? 0),
        /* agents in the file whose withdraw transactions reached their own
         * withdraw target - counted row by row when the file was read */
        'accel' => (int)($s['accel'] ?? 0),
        'fromUpload' => true,
      );
    }
  }
  /* fallback: ledger + float sums (no performance file uploaded yet). The
   * station filter rides on the AGENT record, which is where the region lives
   * before any snapshot exists. Typed daily reports carry no agent, so they
   * only join the office-wide roll-up. */
  $stFilter = $station !== '' ? ' AND a.station = ?' : perf_station_sql('a', $month);
  $stVals = $station !== '' ? array($station) : array();
  $st = db()->prepare('SELECT k.kpi, COUNT(*) n FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                       WHERE k.month = ?' . $stFilter . ' GROUP BY k.kpi');
  $st->execute(array_merge(array($month), $stVals));
  $k = array('served' => 0, 'visit' => 0, 'apk' => 0, 'active' => 0, 'waked' => 0, 'lost' => 0, 'withdraw' => 0,
             'accel' => 0, 'custom' => array(), 'fromUpload' => false);
  foreach ($st->fetchAll() as $r) $k[$r['kpi']] = (int)$r['n'];
  $f = db()->prepare('SELECT COALESCE(SUM(s.float_served),0) f FROM service_history s JOIN agents a ON a.id = s.agent_id
                      WHERE s.month = ?' . $stFilter);
  $f->execute(array_merge(array($month), $stVals));
  $k['float'] = (float)$f->fetch()['f'];
  /* Agents who finished the acceleration campaign. Counted live off the file
   * rows rather than read from the upload snapshot, so it is right even for a
   * month whose snapshot predates the campaign, and DISTINCT because a weekly
   * file lands several times and the same agent is in each one. */
  /* the current performance file only - see accel_map() */
  $luA = latest_perf_upload($month);
  $ac = db()->prepare("SELECT COUNT(*) c FROM service_history s
                       JOIN (SELECT agent_id, MAX(id) mid FROM service_history
                             WHERE upload_id = ? AND wd_target > 0
                             GROUP BY agent_id) m ON m.mid = s.id
                       JOIN agents a ON a.id = s.agent_id
                       WHERE s.wd_txn >= s.wd_target" . $stFilter);
  $ac->execute(array_merge(array($luA ? (int)$luA['id'] : 0), $stVals));
  $k['accel'] = (int)$ac->fetch()['c'];
  if ($station === '') {
    $d = db()->prepare('SELECT COALESCE(SUM(float_served),0) f FROM daily_reports WHERE month = ?');
    $d->execute(array($month));
    $k['float'] += (float)$d->fetch()['f'];
  }
  /*
   * With no performance file yet, the ledger IS the office result - and the
   * bank's own marks are in it (source 'crdb'), so the serving figure already
   * carries them. Split it out anyway: a month whose only file is the bank's
   * must say so, rather than reading as though nothing had been uploaded.
   */
  $bq = db()->prepare("SELECT COUNT(*) n FROM agent_month_kpi k JOIN agents a ON a.id = k.agent_id
                       WHERE k.month = ? AND k.kpi = 'served' AND k.source = 'crdb'" . $stFilter);
  $bq->execute(array_merge(array($month), $stVals));
  $k['servedBank'] = (int)$bq->fetch()['n'];
  $k['servedFile'] = max(0, (int)$k['served'] - $k['servedBank']);
  $k['servedUnlisted'] = (int)crdb_served_extra($month)['unlisted'];
  return $k;
}

/*
 * Where a KPI mark came from, in a shape the agent list can display.
 *
 * The field asked for this after a BDO saw an agent go ACTIVE "by partners"
 * and had no way to tell whether a file had really said so. Every mark now
 * carries WHEN it was made and, for file marks, WHICH upload produced it -
 * "partners" is never a person, it is simply a positive row with no BDO named
 * in that file, and the BDO can now see exactly which file that was.
 */
function mark_provenance($r) {
  return array(
    'by'    => $r['bdo'],
    'src'   => $r['source'],
    'at'    => substr((string)$r['at'], 0, 16),
    'file'  => (string)($r['up_label'] ?? ''),
    'fileAt' => substr((string)($r['up_at'] ?? ''), 0, 16),
    'proof' => ($r['proof'] !== '' || $r['proof_note'] !== ''),
    'note'  => $r['proof_note'],
  );
}

/* KPI catalogue for OFFICE targets/weights (6 KPIs incl. withdraw volume). */
/*
 * ===================== THE MONTH'S KPI SET UP =====================
 *
 * The performance file is not the same file every month. A column gets renamed,
 * a KPI stops being measured, a new one arrives - and until now every one of
 * those was a code change, because the column names and the KPI list were
 * written into the app. The OM would upload a perfectly good file and watch a
 * KPI read zero with nothing to tell him why.
 *
 * So the month carries its own set-up:
 *   - WHICH KPIs count this month (a KPI switched off is not read, not scored
 *     and not shown - it did not exist that month);
 *   - WHICH COLUMN each one is read from, as a list of names to try in order,
 *     so a renamed column is a typing job and not a release;
 *   - HOW to read it - a number to sum, a YES/NO flag to count, a word to match,
 *     or a version to compare against a minimum;
 *   - and NEW KPIs the OM invents, read from the file the same way, with their
 *     own target and weight so they can join the weighted average.
 *
 * Config is per month and CARRIES FORWARD: a new month inherits the last set-up
 * rather than starting blank, exactly like the targets do. Nothing is inherited
 * over a set-up the OM has already saved for that month.
 */
function kpi_builtin_defs() {
  return array(
    'serving'    => array('label' => 'Serving',        'read' => 'served', 'agg' => 'count',
                          'cols' => 'Served Status, Serving Status, served, status',
                          'hint' => 'Counts the agents the file marks SERVED.'),
    'float'      => array('label' => 'Float (SERVED)', 'read' => 'number', 'agg' => 'sum',
                          'cols' => 'Servicing, Float Served, float, floatserved',
                          'hint' => 'Summed, and only for agents the file marks SERVED.'),
    'visits'     => array('label' => 'Agent Visits',   'read' => 'yesno',  'agg' => 'count',
                          'cols' => 'Agent visit, Agent Visits, visit, odk',
                          'hint' => 'Counts YES / 1 / TRUE.'),
    'apk'        => array('label' => 'Agent APK',      'read' => 'version','agg' => 'count',
                          'cols' => 'APK',
                          'hint' => 'Counts agents running at least the required version.'),
    'activeness' => array('label' => 'Agent Activeness','read' => 'text',  'agg' => 'count',
                          'cols' => 'Activeness',
                          'hint' => 'Counts the word ACTIVE. Net of agents that fell asleep.'),
    'withdraw'   => array('label' => 'Withdraw Volume','read' => 'number', 'agg' => 'sum',
                          'cols' => 'Withdraw Volume, withdrawvolume',
                          'hint' => 'Summed across every row.'),
  );
}
function kpi_read_modes() {
  return array(
    'number'  => 'A number - add it up',
    'yesno'   => 'YES / NO - count the YES',
    'text'    => 'A word - count the rows that match',
    'version' => 'A version - count those at or above the minimum',
    'served'  => 'The SERVED status column',
  );
}

/* The set-up in force for a month: saved config, else carried forward, else the
 * built-in defaults. Never writes - reading a month must not create anything. */
function kpi_config($month) {
  static $cache = array();
  if (isset($cache[$month])) return $cache[$month];

  $raw = setting_get('kpi_config_' . $month, '');
  if ($raw === '') {
    /* inherit the most recent set-up so a new month opens configured */
    try {
      $q = db()->prepare("SELECT name, value FROM app_settings
                          WHERE name LIKE 'kpi_config_%' AND name < ?
                          ORDER BY name DESC LIMIT 1");
      $q->execute(array('kpi_config_' . $month));
      if ($r = $q->fetch()) $raw = $r['value'];
    } catch (Exception $e) { /* fall through to defaults */ }
  }
  $saved = $raw !== '' ? json_decode($raw, true) : null;
  if (!is_array($saved)) $saved = array();

  $out = array('kpis' => array(), 'custom' => array());
  foreach (kpi_builtin_defs() as $key => $def) {
    $s = isset($saved['kpis'][$key]) && is_array($saved['kpis'][$key]) ? $saved['kpis'][$key] : array();
    $out['kpis'][$key] = array(
      'label' => $def['label'],
      'on'    => array_key_exists('on', $s) ? (bool)$s['on'] : true,
      'cols'  => (isset($s['cols']) && trim((string)$s['cols']) !== '') ? (string)$s['cols'] : $def['cols'],
      'read'  => (isset($s['read']) && isset(kpi_read_modes()[$s['read']])) ? (string)$s['read'] : $def['read'],
      'agg'   => $def['agg'],
      'hint'  => $def['hint'],
      'builtin' => true,
    );
  }
  if (isset($saved['custom']) && is_array($saved['custom'])) {
    foreach ($saved['custom'] as $c) {
      if (!is_array($c)) continue;
      $key = kpi_custom_key(isset($c['key']) ? $c['key'] : (isset($c['label']) ? $c['label'] : ''));
      if ($key === '') continue;
      $out['custom'][$key] = array(
        'key'   => $key,
        'label' => trim((string)(isset($c['label']) ? $c['label'] : $key)),
        'on'    => array_key_exists('on', $c) ? (bool)$c['on'] : true,
        'cols'  => (string)(isset($c['cols']) ? $c['cols'] : ''),
        'read'  => (isset($c['read']) && isset(kpi_read_modes()[$c['read']])) ? (string)$c['read'] : 'number',
        'agg'   => (isset($c['read']) && $c['read'] === 'number') ? 'sum' : 'count',
        'match' => trim((string)(isset($c['match']) ? $c['match'] : '')),
        'target' => (float)(isset($c['target']) ? $c['target'] : 0),
        'weight' => (int)(isset($c['weight']) ? $c['weight'] : 0),
        'builtin' => false,
      );
    }
  }
  $cache[$month] = $out;
  return $out;
}
function kpi_custom_key($raw) {
  $k = strtolower(preg_replace('/[^a-z0-9]+/i', '_', trim((string)$raw)));
  $k = trim($k, '_');
  /* saving sends the key back, so strip the prefix before adding it again -
   * otherwise every save grew another x_ and the KPI changed identity */
  while (strpos($k, 'x_') === 0) $k = substr($k, 2);
  if ($k === '') return '';
  return 'x_' . substr($k, 0, 28);
}
/*
 * Read ONE value out of a spreadsheet row for one KPI.
 *
 * The column is found by trying the configured names in order, so the OM can
 * put the new header first and leave the old one behind it - the file that
 * arrives before the rename still reads, and so does the one after.
 */
/*
 * The column names in force for one built-in KPI this month: what the OM typed
 * if he has been in and changed it, otherwise the names the app has always
 * known. This is what makes a renamed header a typing job instead of a release.
 */
function kpi_cols_for($month, $key, $fallback) {
  if ((string)$month === '') return $fallback;
  $cfg = kpi_config($month);
  if (empty($cfg['kpis'][$key]['cols'])) return $fallback;
  $out = array();
  foreach (explode(',', (string)$cfg['kpis'][$key]['cols']) as $c) { $c = trim($c); if ($c !== '') $out[] = $c; }
  /* the built-in names stay behind his as a safety net, so a file that still
   * carries the old header keeps reading while the change lands */
  foreach ($fallback as $f) if (!in_array($f, $out, true)) $out[] = $f;
  return $out;
}

function kpi_cell($row, $def) {
  $idx = row_index($row);
  $names = array();
  foreach (explode(',', (string)$def['cols']) as $c) { $c = trim($c); if ($c !== '') $names[] = $c; }
  if (!$names) return '';
  return (string)pick($idx, $names);
}
function kpi_value($row, $def, $requiredApk = '2.0') {
  $v = kpi_cell($row, $def);
  switch ($def['read']) {
    case 'number':  return num($v);
    case 'yesno':   return yesno($v) === 'YES' ? 1 : 0;
    case 'served':  return served_status($v) === 'SERVED' ? 1 : 0;
    case 'version': return apk_is_yes($v, $requiredApk) ? 1 : 0;
    case 'text':
      $want = strtoupper(trim((string)(isset($def['match']) ? $def['match'] : 'ACTIVE')));
      if ($want === '') $want = 'ACTIVE';
      return strtoupper(trim((string)$v)) === $want ? 1 : 0;
  }
  return 0;
}

function office_kpi_defs() {
  return array(
    'serving' => 'served',
    'float' => 'float',
    'visits' => 'visit',
    'apk' => 'apk',
    'activeness' => 'active',
    /* Withdraw VOLUME is no longer an office target. It answered 'how much
     * was withdrawn', which is not what the campaign asks - one large agent
     * could carry a month in which nobody completed anything. What the office
     * is set now is the same all-or-nothing count the officers are set: how
     * many agents reached their own withdraw target. */
    'accel' => 'accel',
  );
}

/*
 * Office attainment + REAL weighted achievement. When the OM has set weights
 * (summing 100) the achievement is the weighted average; otherwise the plain
 * average of KPIs that have targets.
 */
/*
 * Office attainment for a month, optionally for ONE SA station. Targets are
 * stored per (month, station); station '' is the office-wide row. If the OM has
 * not typed targets for the chosen station yet we fall back to the office row
 * and say so via targetsFrom, so a station never silently reads 0% against
 * targets that were never set for it.
 */
function office_attainment($month, $station = '') {
  $a = month_actuals($month, $station);
  $tg = db()->prepare('SELECT * FROM targets WHERE month = ? AND station = ?');
  $tg->execute(array($month, $station));
  $t = $tg->fetch();
  $targetsFrom = $t ? ($station === '' ? 'office' : 'station') : 'none';
  if (!$t && $station !== '') {
    $tg2 = db()->prepare('SELECT * FROM targets WHERE month = ? AND station = ""');
    $tg2->execute(array($month));
    $t = $tg2->fetch();
    if ($t) $targetsFrom = 'office-fallback';
  }
  $att = array(); $wsum = 0; $wacc = 0; $sum = 0; $nn = 0;
  $cfg = kpi_config($month);
  foreach (office_kpi_defs() as $col => $ak) {
    /* a KPI the OM switched off did not exist this month - it is not read, not
     * scored and not shown, rather than sitting on the board reading 0% */
    if (isset($cfg['kpis'][$col]) && empty($cfg['kpis'][$col]['on'])) continue;
    $target = $t ? (float)($t[$col . '_target'] ?? 0) : 0;
    $w = $t ? (int)($t[$col . '_w'] ?? 0) : 0;
    $actual = (float)($a[$ak] ?? 0);
    $pct = $target > 0 ? min(100, (int)round($actual / $target * 100)) : null;
    $att[$col] = array('actual' => $actual, 'target' => $target, 'weight' => $w, 'pct' => $pct);
    if ($pct !== null) { $sum += $pct; $nn++; if ($w > 0) { $wacc += $pct * $w; $wsum += $w; } }
  }
  /* KPIs the OM added himself. Their target and weight live with the KPI (one
   * office-wide figure, not per station) so a brand-new measure can join the
   * weighted average the month it appears. */
  foreach ($cfg['custom'] as $key => $def) {
    if (empty($def['on'])) continue;
    $actual = (float)(isset($a['custom'][$key]) ? $a['custom'][$key] : 0);
    $target = (float)$def['target'];
    $w = (int)$def['weight'];
    $pct = $target > 0 ? min(100, (int)round($actual / $target * 100)) : null;
    $att[$key] = array('actual' => $actual, 'target' => $target, 'weight' => $w, 'pct' => $pct,
                       'label' => $def['label'], 'custom' => true);
    if ($pct !== null) { $sum += $pct; $nn++; if ($w > 0) { $wacc += $pct * $w; $wsum += $w; } }
  }
  $achievement = $wsum > 0 ? (int)round($wacc / $wsum) : ($nn ? (int)round($sum / $nn) : null);
  return array('attainment' => $att, 'achievement' => $achievement, 'weighted' => $wsum > 0,
               'fromUpload' => !empty($a['fromUpload']), 'waked' => $a['waked'], 'lost' => $a['lost'],
               /* which file each serve came from - the screen says it out loud */
               'servedFile' => (int)($a['servedFile'] ?? 0),
               'servedBank' => (int)($a['servedBank'] ?? 0),
               'servedUnlisted' => (int)($a['servedUnlisted'] ?? 0),
               'station' => $station, 'targetsFrom' => $targetsFrom);
}

/*
 * THE OFFICE'S KPI WEIGHTS FOR THE MONTH - the ones typed on the office
 * monthly targets, found the way the dashboard finds them: the station's own
 * row, else the office-wide row. Returns col => weight and where they came
 * from ('station', 'office' or 'none').
 */
function office_weights($month, $station) {
  $q = db()->prepare('SELECT * FROM targets WHERE month = ? AND station = ?');
  $q->execute(array($month, $station));
  $t = $q->fetch(); $from = $t ? ($station === '' ? 'office' : 'station') : 'none';
  if (!$t && $station !== '') {
    $q->execute(array($month, ''));
    $t = $q->fetch();
    if ($t) $from = 'office';
  }
  $w = array();
  foreach (array_keys(office_kpi_defs()) as $col) $w[$col] = $t ? (int)($t[$col . '_w'] ?? 0) : 0;
  return array('weights' => $w, 'from' => $from);
}

/* One BDO's actuals for a month: ledger credits + float (uploads + his typed daily reports). */
/* Agents in his round at this moment. This is a STANDING figure, not work
 * done in the month, which is exactly why base growth cannot be scored the
 * way the other KPIs are - see bdo_score(). */
/*
 * AGENTS WHO FINISHED THE ACCELERATION CAMPAIGN.
 *
 * All or nothing, deliberately. An agent with 3 of 35 and an agent with 0 of
 * 30 have both failed the campaign; scoring them 8% and 0% would pay a little
 * for work the campaign itself does not recognise, and would let a round full
 * of near-misses out-score a round where agents actually got there.
 *
 * DISTINCT because a weekly file lands several times a month and an agent
 * appears in each one - he is one agent who finished, not four.
 */
function accel_count($month, $bdo) {
  /* his agents' latest row with a target, and only where that row's
   * transactions reached its own target */
  $lu = latest_perf_upload($month);
  $q = db()->prepare("SELECT COUNT(*) c FROM service_history s
                      JOIN (SELECT agent_id, MAX(id) mid FROM service_history
                            WHERE upload_id = ? AND bdo = ? AND wd_target > 0
                            GROUP BY agent_id) m ON m.mid = s.id
                      WHERE s.wd_txn >= s.wd_target");
  $q->execute(array($lu ? (int)$lu['id'] : 0, $bdo));
  $r = $q->fetch();
  return $r ? (int)$r['c'] : 0;
}
function bdo_base_count($month, $bdo) {
  $q = db()->prepare('SELECT COUNT(*) c FROM base WHERE month = ? AND bdo = ?');
  $q->execute(array($month, $bdo));
  $r = $q->fetch();
  return $r ? (int)$r['c'] : 0;
}
/*
 * Where he ended last month: the floor this month's growth is measured from.
 * The OM can overrule it, but he should rarely have to.
 *
 * MEASURED THE SAME WAY AS THE ROUND ITSELF, or growth is a mirage.
 *
 * This used to read last month's base table directly. Once the round became
 * every agent ever held (ensure_base_join), last month's table and this
 * month's round were counted by two different rules - and the month the
 * change shipped in, a man whose August table said 150 and whose joined
 * September round said 300 would have scored 150 agents of 'growth' for
 * recruiting nobody at all. The floor is now the same question the join asks:
 * how many agents, as of the end of last month, were last held by him. Growth
 * is then exactly the agents he added since - and nothing he already had.
 */
function base_start_default($month, $bdo) {
  /* An officer who holds a branch has a round of his branch agents, location
   * or not - so his floor counts them the same way, or every uncaptured shop
   * in his branch would read as growth he did not make. */
  $hb = db()->prepare('SELECT 1 FROM bdo_branches WHERE bdo = ? LIMIT 1');
  $hb->execute(array($bdo));
  $locRule = $hb->fetch() ? '' : " AND TRIM(a.physical_location) <> ''";
  $q = db()->prepare("SELECT COUNT(*) c
                      FROM base b
                      JOIN (SELECT agent_id, MAX(month) m FROM base
                            WHERE month < ? GROUP BY agent_id) last
                        ON last.agent_id = b.agent_id AND last.m = b.month
                      JOIN agents a ON a.id = b.agent_id
                      LEFT JOIN wont_return w ON w.agent_id = b.agent_id
                      /* exactly the join's own rules, so floor and round agree */
                      WHERE b.bdo = ? AND w.agent_id IS NULL" . $locRule);
  $q->execute(array($month, $bdo));
  $r = $q->fetch();
  return $r ? (int)$r['c'] : 0;
}
/*
 * ============== AGENTS THAT FELL ASLEEP ON HIS ROUND THIS MONTH ==============
 *
 * Waking agents was only ever half of activeness. The same month also puts
 * agents to sleep, and the officer's score counted only the ones he woke: a
 * man who woke 5 while 18 of his agents went silent scored as though he had
 * gained 5. The BDO Performance Report beside that score has printed all
 * three figures for months - INACTIVE TO ACTIVE, ACTIVE TO INACTIVE, NET
 * ACTIVE - so the office could already SEE the loss. The score was the only
 * thing in the room ignoring the middle column.
 *
 * The OFFICE has been scored on the net all along (combined_performance:
 * waked minus slept, negative and all). This is that same rule, applied to
 * the officer, counted on HIS round.
 *
 * HIS ROUND, AND NOTHING ELSE. An agent can only fall asleep on the officer
 * who holds him: the branches he holds under the October 2026 rules, or the
 * base list he was given before them. An officer with neither - the activeness
 * specialist works the whole office rather than a round - has nothing that can
 * fall asleep ON him, so the answer is nought, never a number borrowed from
 * the office total.
 *
 * READ EXACTLY AS THE REPORT READS IT, or the score and the column printed
 * beside it would contradict each other on the same page: the performance
 * file's own previous-month and this-month columns first, the bank's reading,
 * the same two columns scorecard_build() draws the ACTIVE TO INACTIVE figure
 * from; and only where that file carries no activeness columns does it fall
 * back to the agent's stored transition - where, as there, an agent WOKEN
 * this month is not also counted as lost by the man who woke him.
 */
function bdo_lost_count($month, $bdo) {
  /* one answer per officer per request: the base screen asks for his actuals
   * twice over (shown and if-cleared) and the loss is the same both times -
   * a flag is a claim under query, and nobody claims an agent fell asleep */
  static $cache = array();
  $ck = $month . '|' . $bdo;
  if (isset($cache[$ck])) return $cache[$ck];
  $ex = perf_station_sql('a', $month);
  if (perf_rules_on($month) && count(bdo_branch_list($bdo))) {
    $round = 'JOIN bdo_branches bb ON bb.branch = a.branch AND bb.bdo = ?';
    $rv = array($bdo);
  } else {
    $round = 'JOIN base bs ON bs.agent_id = a.id AND bs.month = ? AND bs.bdo = ?';
    $rv = array($month, $bdo);
  }
  $n = null;
  $lu = latest_perf_upload($month);
  if ($lu) {
    try {
      /* does this file carry the two activeness columns at all? A file from
       * before schema v34 does not, and counting nought from it would read as
       * "nobody fell asleep" when the truth is "the file cannot say" */
      $h = db()->prepare("SELECT 1 FROM service_history WHERE upload_id = ? AND (act_prev <> '' OR act_cur <> '') LIMIT 1");
      $h->execute(array((int)$lu['id']));
      if ($h->fetch()) {
        $q = db()->prepare("SELECT COUNT(DISTINCT a.id) c
                            FROM service_history s
                            JOIN agents a ON a.id = s.agent_id
                            $round
                            WHERE s.upload_id = ? AND s.act_prev = 'ACTIVE' AND s.act_cur <> 'ACTIVE'" . $ex);
        $q->execute(array_merge($rv, array((int)$lu['id'])));
        $n = (int)$q->fetch()['c'];
      }
    } catch (Exception $e) { $n = null; /* v34 not applied - the fallback below */ }
  }
  if ($n === null) {
    $q = db()->prepare("SELECT COUNT(*) c FROM agents a
                        $round
                        WHERE UPPER(TRIM(a.act_current)) = 'INACTIVE'
                          AND UPPER(TRIM(CASE WHEN a.act_base_month = ? AND a.act_base <> ''
                                              THEN a.act_base ELSE a.act_prev END)) = 'ACTIVE'
                          AND NOT EXISTS (SELECT 1 FROM agent_month_kpi k
                                          WHERE k.month = ? AND k.agent_id = a.id AND k.kpi = 'active')" . $ex);
    $q->execute(array_merge($rv, array($month, $month)));
    $n = (int)$q->fetch()['c'];
  }
  $cache[$ck] = $n;
  return $n;
}

/*
 * ACTIVENESS AS THE OFFICE HAS ALWAYS COUNTED IT: WOKEN MINUS SLEPT.
 *
 * Applied at every exit of bdo_actuals() and bdo_actuals_unflagged(), so the
 * system holds ONE activeness figure for an officer whichever door a screen
 * came in by. 'active' is the NET - the number the KPI is scored on - and the
 * two halves ride beside it as 'waked' and 'lost', so a screen can print the
 * arithmetic instead of a number nobody can check. Exactly the shape
 * month_actuals() has always handed the office.
 *
 * THE NET CAN BE NEGATIVE AND IS NOT FLOORED. A month that lost more than it
 * woke went backwards, and going backwards has to COST the score rather than
 * merely fail to add to it - the same rule, for the same reason, as the
 * office's own. bdo_score() caps attainment at 100 above and nothing below,
 * and the screens have drawn a negative KPI as GOING BACKWARDS since v2.0.
 */
function bdo_net_active($k, $month, $bdo) {
  $k['waked'] = (int)$k['active'];
  $k['lost'] = bdo_lost_count($month, $bdo);
  $k['active'] = $k['waked'] - $k['lost'];
  return $k;
}
function bdo_actuals($month, $bdo) {
  /* from October 2026 an officer who holds branches is read off them */
  $br = branch_actuals($month, $bdo, false);
  if ($br !== null) return bdo_net_active($br, $month, $bdo);
  $st = db()->prepare('SELECT kpi, COUNT(*) n FROM agent_month_kpi WHERE month = ? AND bdo = ? GROUP BY kpi');
  $st->execute(array($month, $bdo));
  $k = array('served' => 0, 'visit' => 0, 'apk' => 0, 'active' => 0);
  foreach ($st->fetchAll() as $r) $k[$r['kpi']] = (int)$r['n'];

  /* Typed DAILY REPORTS feed ONLY float + APK. Serving, visits and activeness
   * count EXCLUSIVELY from per-agent taps on the agent list (kpi_mark ledger),
   * so we always know WHICH agent got it and by WHOM - and the next upload can
   * flag mismatches. */
  $d = db()->prepare('SELECT COALESCE(SUM(float_served),0) f, COALESCE(SUM(apk),0) a
                      FROM daily_reports WHERE month = ? AND bdo = ?');
  $d->execute(array($month, $bdo));
  $dr = $d->fetch();
  $k['apk'] = max($k['apk'], (int)$dr['a']);

  $f = db()->prepare('SELECT COALESCE(SUM(float_served),0) f FROM service_history WHERE month = ? AND bdo = ?');
  $f->execute(array($month, $bdo));
  $k['float'] = (float)$f->fetch()['f'] + (float)$dr['f'];
  $k['base'] = bdo_base_count($month, $bdo);
  $k['accel'] = accel_count($month, $bdo);
  return bdo_net_active($k, $month, $bdo);
}

/*
 * The same actuals, but WITHOUT the claims that currently carry a flag.
 *
 * This is not a punishment - the BDO keeps his credits until the OM rules. It
 * exists so he can see, side by side, the score he is showing and the score he
 * would be left with if every flag against him were upheld. The gap between the
 * two is exactly what he stands to lose by ignoring them, which is a far better
 * motivator than a red number he cannot interpret.
 */
function bdo_actuals_unflagged($month, $bdo) {
  $br = branch_actuals($month, $bdo, true);
  if ($br !== null) return bdo_net_active($br, $month, $bdo);
  $st = db()->prepare("SELECT k.kpi, COUNT(*) n
                       FROM agent_month_kpi k
                       WHERE k.month = ? AND k.bdo = ?
                         AND NOT EXISTS (SELECT 1 FROM flags f
                                         WHERE f.month = k.month AND f.agent_id = k.agent_id
                                           AND f.bdo = k.bdo AND f.kpi = k.kpi)
                       GROUP BY k.kpi");
  $st->execute(array($month, $bdo));
  $k = array('served' => 0, 'visit' => 0, 'apk' => 0, 'active' => 0);
  foreach ($st->fetchAll() as $r) $k[$r['kpi']] = (int)$r['n'];

  /* float and typed APK are not per-agent claims, so nothing there is flagged */
  $d = db()->prepare('SELECT COALESCE(SUM(float_served),0) f, COALESCE(SUM(apk),0) a
                      FROM daily_reports WHERE month = ? AND bdo = ?');
  $d->execute(array($month, $bdo));
  $dr = $d->fetch();
  $k['apk'] = max($k['apk'], (int)$dr['a']);
  $f = db()->prepare('SELECT COALESCE(SUM(float_served),0) f FROM service_history WHERE month = ? AND bdo = ?');
  $f->execute(array($month, $bdo));
  $k['float'] = (float)$f->fetch()['f'] + (float)$dr['f'];
  $k['base'] = bdo_base_count($month, $bdo);
  $k['accel'] = accel_count($month, $bdo);
  return bdo_net_active($k, $month, $bdo);
}

/*
 * WHAT ACTUALLY COUNTS TOWARDS A SCORE.
 *
 * A flag is the office file saying it cannot see the work a claim describes.
 * Until that is resolved the claim is unproven - and an unproven claim was
 * still being weighed into the month's score, so a man who marked a hundred
 * agents the file had never heard of scored as if he had served them. The
 * flags sat beside the score, contradicting it, and the score was the number
 * anybody actually read.
 *
 * So the score is built from unflagged claims only. Nothing is deleted and
 * nothing is accused: the claim stands, the officer can answer it, and the
 * moment the OM CLEARS the flag the credit returns to the score by itself,
 * because clearing removes the flag row this reads.
 *
 * Before any performance file is uploaded there are no flags, so this is the
 * same as the raw actuals - which is why it needs no month-status test.
 *
 * It exists as its own name rather than as bdo_actuals_unflagged() spelled
 * out at ten call sites, so 'what counts' is one decision in one place.
 */
function bdo_scored_actuals($month, $bdo) {
  return bdo_actuals_unflagged($month, $bdo);
}

/* KPI key mapping: target/weight column prefix => actuals key */
/*
 * THE PER-AGENT KPIs IN PLAY THIS MONTH.
 *
 * The month's set-up (v1.45.0) switched a KPI off for the office dashboard and
 * stopped there. Everything closer to the work carried on as if nothing had
 * changed: the BDO still saw the chip on every agent in his round and could
 * still tap it, his weighted score still counted it, and his score panel still
 * drew a bar for it. Switching a KPI off has to mean it did not exist that
 * month - everywhere, not only on the board the OM happens to be looking at.
 *
 * Returns the per-agent keys ('served','visit','apk','active'), which is what
 * the ledger and the chips speak; the set-up is written in office terms
 * ('serving','visits','apk','activeness'), so map between them here once.
 */
function kpi_marks_active($month) {
  static $cache = array();
  if (isset($cache[$month])) return $cache[$month];
  $map = array('serving' => 'served', 'visits' => 'visit', 'apk' => 'apk', 'activeness' => 'active');
  $out = array();
  $cfg = kpi_config($month);
  foreach ($map as $col => $mark) {
    if (!isset($cfg['kpis'][$col]) || !empty($cfg['kpis'][$col]['on'])) $out[] = $mark;
  }
  $cache[$month] = $out;
  return $out;
}

function kpi_defs() {
  return array(
    'serving' => 'served',
    'float' => 'float',
    'visits' => 'visit',
    'apk' => 'apk',
    'activeness' => 'active',
    /* GROWING THE ROUND. Scored from where he ended, not from zero -
     * see bdo_score() and schema v22. */
    'base' => 'base',
    /* transaction acceleration: agents who reached their campaign target */
    'accel' => 'accel',
  );
}

/*
 * Weighted score for one BDO: per-KPI attainment (capped 100) weighted by the
 * OM-assigned percentages. KPIs with no weight or no target are skipped and the
 * remaining weights are renormalized. Flag: red < 50, excellent >= 80.
 */
function bdo_score($actuals, $t) {
  $kpis = array(); $wsum = 0; $acc = 0;
  /* the month's own set-up decides which KPIs count - a KPI switched off is
   * not scored, so it cannot drag his weighted average down to zero for work
   * nobody asked him to do */
  $cfg = kpi_config(isset($t['month']) ? $t['month'] : open_month());
  foreach (kpi_defs() as $col => $ak) {
    if (isset($cfg['kpis'][$col]) && empty($cfg['kpis'][$col]['on'])) continue;
    $target = (float)$t[$col . '_target'];
    $w = (int)$t[$col . '_w'];
    $actual = (float)$actuals[$ak];
    if ($col === 'base') {
      /*
       * GROWTH, NOT SIZE.
       *
       * Every other KPI starts each month at nothing. The round does not: he
       * begins with the agents he ended on. Scoring 'reach 350' as
       * actual/target would pay him for 279 agents he already had and hand a
       * man with a big round 80% for doing nothing at all.
       *
       * So the floor moves to where he ended. 279 -> 350 is a target of 71
       * new agents, the 280th is the first that counts, and the man who
       * ended on 40 and the man who ended on 300 are both scored on what
       * they actually added.
       */
      $start = (float)(isset($t['base_start']) ? $t['base_start'] : 0);
      $room = $target - $start;
      $pct = $room > 0 ? min(100, max(0, round(($actual - $start) / $room * 100))) : null;
      $kpis[$col] = array('actual' => $actual, 'target' => $target, 'weight' => $w, 'pct' => $pct,
                          'start' => $start, 'gained' => max(0, $actual - $start), 'needed' => max(0, $room));
    } else {
      $pct = $target > 0 ? min(100, round($actual / $target * 100)) : null;
      $kpis[$col] = array('actual' => $actual, 'target' => $target, 'weight' => $w, 'pct' => $pct);
      /* activeness is a net (bdo_net_active): carry both halves, so the screen
       * can print "9 woken - 14 slept" rather than a bare -5 the officer has
       * no way of checking. $pct is NOT floored here - a negative attainment
       * must be able to pull his weighted average down. */
      if ($col === 'activeness') {
        $kpis[$col]['waked'] = (int)(isset($actuals['waked']) ? $actuals['waked'] : $actual);
        $kpis[$col]['lost'] = (int)(isset($actuals['lost']) ? $actuals['lost'] : 0);
      }
    }
    if ($w > 0 && $target > 0) { $acc += $pct * $w; $wsum += $w; }
  }
  $score = $wsum > 0 ? round($acc / $wsum) : null;
  $flag = $score === null ? 'none' : ($score < 50 ? 'red' : ($score >= 80 ? 'excellent' : 'mid'));
  return array('kpis' => $kpis, 'score' => $score, 'flag' => $flag);
}

/* ---------- commission math (30% fixed / 70% variable; release table) ---------- */

function release_for($achievement) {
  $a = (float)$achievement;
  if ($a >= 90) return 1.0;
  if ($a >= 80) return 0.8;
  if ($a >= 70) return 0.6;
  if ($a >= 60) return 0.4;
  if ($a >= 50) return 0.2;
  return 0.0;
}

/* ---------- TOTP 2FA (RFC 6238, authenticator apps) - no dependencies ---------- */

function totp_secret_new() {
  $map = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  $s = '';
  for ($i = 0; $i < 32; $i++) $s .= $map[random_int(0, 31)];
  return $s;
}
function b32_decode($s) {
  $map = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  $s = strtoupper(preg_replace('/[^A-Za-z2-7]/', '', (string)$s));
  $bits = ''; $out = '';
  for ($i = 0; $i < strlen($s); $i++) {
    $v = strpos($map, $s[$i]);
    if ($v === false) continue;
    $bits .= str_pad(decbin($v), 5, '0', STR_PAD_LEFT);
  }
  for ($i = 0; $i + 8 <= strlen($bits); $i += 8) $out .= chr(bindec(substr($bits, $i, 8)));
  return $out;
}
function totp_code($secret, $slice = 0) {
  $t = pack('N', 0) . pack('N', (int)floor(time() / 30) + $slice);
  $h = hash_hmac('sha1', $t, b32_decode($secret), true);
  $o = ord($h[19]) & 0xf;
  $c = ((ord($h[$o]) & 0x7f) << 24 | ord($h[$o + 1]) << 16 | ord($h[$o + 2]) << 8 | ord($h[$o + 3])) % 1000000;
  return str_pad((string)$c, 6, '0', STR_PAD_LEFT);
}
/* accepts the previous/current/next 30s window (clock drift on phones) */
function totp_verify($secret, $code) {
  $code = preg_replace('/\D/', '', (string)$code);
  if (strlen($code) !== 6 || $secret === '') return false;
  for ($s = -1; $s <= 1; $s++) if (hash_equals(totp_code($secret, $s), $code)) return true;
  return false;
}

/* ---------- wake-proof photos (receipt pictures) ---------- */

/* Decodes a data-URL image (jpeg/png/webp), verifies magic bytes, caps size,
 * saves under uploads/proofs with a random name. Returns the filename. */
function save_proof_image($dataUrl) {
  if (!preg_match('#^data:image/(jpeg|png|webp);base64,#', (string)$dataUrl, $m)) {
    fail('Take a photo of the agent\'s transaction receipts to wake him', 400, array('needProof' => true));
  }
  $raw = base64_decode(substr($dataUrl, strpos($dataUrl, ',') + 1), true);
  if ($raw === false || strlen($raw) < 100) fail('Photo unreadable - try again', 400, array('needProof' => true));
  if (strlen($raw) > 4 * 1024 * 1024) fail('Photo too large - try again', 400, array('needProof' => true));
  $magicOk = (substr($raw, 0, 3) === "\xFF\xD8\xFF") ||                  /* jpeg */
             (substr($raw, 0, 8) === "\x89PNG\r\n\x1a\n") ||             /* png  */
             (substr($raw, 0, 4) === 'RIFF' && substr($raw, 8, 4) === 'WEBP');
  if (!$magicOk) fail('That file is not a photo', 400, array('needProof' => true));
  $ext = $m[1] === 'jpeg' ? 'jpg' : $m[1];
  $dir = dirname(__DIR__) . '/uploads/proofs';
  if (!is_dir($dir)) @mkdir($dir, 0755, true);
  $name = bin2hex(random_bytes(16)) . '.' . $ext;
  if (file_put_contents($dir . '/' . $name, $raw) === false) fail('Could not store the photo - contact admin', 500);
  return $name;
}

/*
 * Activeness specialist: his ONLY KPI is activeness = waked + recruited, less
 * anything that fell asleep on a round of his own. He normally holds no branch
 * and no base list - he works the whole office - so bdo_lost_count() has
 * nothing to count against him and his figure is the plain tally it has always
 * been. Where he HAS been given a round, the same net applies to him as to
 * everybody else: one rule, not a second one for the specialist.
 */
function bdo_score_specialist($actuals, $t) {
  $target = (float)$t['activeness_target'];
  $actual = (float)$actuals['active'];
  $pct = $target > 0 ? min(100, round($actual / $target * 100)) : null;
  $flag = $pct === null ? 'none' : ($pct < 50 ? 'red' : ($pct >= 80 ? 'excellent' : 'mid'));
  return array('kpis' => array('activeness' => array('actual' => $actual, 'target' => $target, 'weight' => 100, 'pct' => $pct,
                                                     'waked' => (int)(isset($actuals['waked']) ? $actuals['waked'] : $actual),
                                                     'lost' => (int)(isset($actuals['lost']) ? $actuals['lost'] : 0))),
               'score' => $pct, 'flag' => $flag);
}
function user_specialty($username) {
  $st = db()->prepare('SELECT specialty FROM users WHERE username = ?');
  $st->execute(array($username));
  $r = $st->fetch();
  return $r ? (string)$r['specialty'] : '';
}

/* The activeness specialist never types a daily report - any REAL field action
 * he takes today (wake, won't-return, form, recruit) counts as his report sent
 * for the day. Sent same-day, so it can never be LATE. */
function specialist_touch_report($user) {
  if (!isset($user['specialty']) || $user['specialty'] !== 'activeness') return;
  db()->prepare('INSERT IGNORE INTO daily_reports (bdo, report_date, month, float_served, visited, waked, apk, note)
                 VALUES (?,?,?,0,0,0,0, "auto: activeness field work")')
      ->execute(array($user['username'], date('Y-m-d'), date('Y-m')));
}

function setting_del($name) {
  db()->prepare('DELETE FROM app_settings WHERE name = ?')->execute(array($name));
}

/* Erase EVERYTHING attributed to one BDO: his live taps AND the credits the
 * uploaded file gave him (served/visit/apk/active by him, his float rows) AND
 * his saved base. His performance reads zero after this; the office month
 * totals (dashboard snapshot) are separate and stay until uploads are erased.
 * scope 'month' = open month only, 'all' = his entire history. Returns counts. */
function erase_bdo_data($bdo, $scope) {
  $month = open_month();
  $mw = $scope === 'month' ? ' AND month = ?' : '';
  $mv = $scope === 'month' ? array($bdo, $month) : array($bdo);
  $pq = db()->prepare("SELECT proof FROM agent_month_kpi WHERE bdo = ? AND proof <> ''" . $mw);
  $pq->execute($mv);
  foreach ($pq->fetchAll() as $r) {
    $f = preg_replace('/[^a-z0-9.]/', '', (string)$r['proof']);
    if ($f !== '') @unlink(dirname(__DIR__) . '/uploads/proofs/' . $f);
  }
  db()->prepare('UPDATE agents a JOIN agent_month_kpi k ON k.agent_id = a.id
                 SET a.act_current = "INACTIVE"
                 WHERE k.month = ? AND k.kpi = "active" AND k.bdo = ? AND k.source = "bdo" AND a.act_month = ?')
      ->execute(array($month, $bdo, $month));
  $n = array();
  $d = db()->prepare("DELETE FROM agent_month_kpi WHERE bdo = ?" . $mw);
  $d->execute($mv); $n['marks'] = $d->rowCount();
  $d = db()->prepare("DELETE FROM service_history WHERE bdo = ?" . $mw);
  $d->execute($mv); $n['services'] = $d->rowCount();
  $d = db()->prepare("DELETE FROM base WHERE bdo = ?" . $mw);
  $d->execute($mv); $n['base'] = $d->rowCount();
  $d = db()->prepare("DELETE FROM daily_reports WHERE bdo = ?" . $mw);
  $d->execute($mv); $n['reports'] = $d->rowCount();
  $d = db()->prepare("DELETE FROM float_shortages WHERE bdo = ?" . $mw);
  $d->execute($mv); $n['shortages'] = $d->rowCount();
  if ($scope === 'month') {
    $d = db()->prepare('DELETE FROM wont_return WHERE bdo = ? AND at LIKE ?');
    $d->execute(array($bdo, $month . '%')); $n['wontReturn'] = $d->rowCount();
    $d = db()->prepare('DELETE FROM recruits WHERE bdo = ? AND submitted_at LIKE ?');
    $d->execute(array($bdo, $month . '%')); $n['recruits'] = $d->rowCount();
  } else {
    $d = db()->prepare('DELETE FROM wont_return WHERE bdo = ?');
    $d->execute(array($bdo)); $n['wontReturn'] = $d->rowCount();
    $d = db()->prepare('DELETE FROM recruits WHERE bdo = ?');
    $d->execute(array($bdo)); $n['recruits'] = $d->rowCount();
  }
  return $n;
}

/* ---------- high-earner bands (A..E, else F) ----------
 * The OM's commission list drives priority. Every agent list shows which band
 * an agent belongs to so a BDO instantly sees who is worth the trip. Agents
 * that are not on the list at all read LIST F.
 *
 * THE LADDER, ONE DEFINITION (v2.12). ABOVE 2M is A, ABOVE 1M is B, ABOVE 500K
 * is C, ABOVE 100K is D, ABOVE 50K is E - always ABOVE, so a figure exactly on
 * a line belongs to the band below it, and 50,000 itself is not on the list at
 * all. The upload, the band drawn on every agent row and the A..E filter on
 * the agent list all read it from here: three copies of five numbers is three
 * chances for the office to be shown a band the filter disagrees with. */
function he_bands() {
  return array(
    array('b' => 'A', 'min' => 2000000, 'max' => null),
    array('b' => 'B', 'min' => 1000000, 'max' => 2000000),
    array('b' => 'C', 'min' => 500000,  'max' => 1000000),
    array('b' => 'D', 'min' => 100000,  'max' => 500000),
    array('b' => 'E', 'min' => 50000,   'max' => 100000)
  );
}
/* The floor of the list: anything at or under this is not a priority at all. */
function he_floor() { $b = he_bands(); return (float)$b[count($b) - 1]['min']; }
function he_band_of($commission) {
  $c = (float)$commission;
  foreach (he_bands() as $r) if ($c > $r['min']) return $r['b'];
  return 'F';
}
function he_band_map() {
  static $map = null;
  if ($map !== null) return $map;
  $map = array();
  try {
    foreach (db()->query('SELECT acc, commission FROM high_earners')->fetchAll() as $r) {
      $map[$r['acc']] = he_band_of($r['commission']);
    }
  } catch (Exception $e) { /* table not created yet */ }
  return $map;
}
function he_band($acc) {
  $m = he_band_map();
  return isset($m[$acc]) ? $m[$acc] : 'F';
}

/*
 * IS THIS LIST STILL THIS MONTH'S? (v2.12)
 *
 * The bands decide which agents every BDO chases first, and the list is
 * replaced by hand - so a list uploaded in September quietly sends the whole
 * field after September's money. Nothing on any screen used to say when it
 * came in, which is exactly how a stale list survives. This is what the upload
 * screen prints above the button: how many agents, from which column of the
 * file, who uploaded it and when, and how they fell across A..E. An empty
 * A, B and C is the giveaway that the wrong column was read.
 */
function he_status() {
  $out = array('count' => 0, 'at' => '', 'by' => '', 'month' => '', 'col' => '',
               'bands' => array('A' => 0, 'B' => 0, 'C' => 0, 'D' => 0, 'E' => 0),
               'top' => 0, 'sum' => 0, 'stale' => false);
  try {
    $r = db()->query('SELECT COUNT(*) n, MAX(at) at, MAX(commission) top, SUM(commission) sum FROM high_earners')->fetch();
    $out['count'] = (int)$r['n'];
    if (!$out['count']) return $out;
    $out['at'] = (string)$r['at'];
    $out['top'] = (float)$r['top'];
    $out['sum'] = (float)$r['sum'];
    $out['month'] = substr($out['at'], 0, 7);
    $out['stale'] = $out['month'] !== '' && $out['month'] !== open_month();
    $l = db()->query('SELECT by_user FROM high_earners ORDER BY at DESC, id DESC LIMIT 1')->fetch();
    if ($l) $out['by'] = (string)$l['by_user'];
    $out['col'] = (string)setting_get('he_source_col', '');
    foreach (he_band_map() as $b) if (isset($out['bands'][$b])) $out['bands'][$b]++;
  } catch (Exception $e) { /* table not created yet */ }
  return $out;
}

/* Field users (BDOs) work ONE region. The OM may still inspect any station. */
/*
 * WHICH REGION AM I LOOKING AT?
 *
 * A field user is pinned to the home station and can never see another - that
 * is his patch. Management follows `view_station`, a single choice the OM makes
 * once and which then governs EVERY screen: agent list, flags, live board,
 * targets, commission. Before this, the picker on the dashboard changed the
 * dashboard only, so the agent list still showed regions the office had stopped
 * working. Empty means "all stations".
 */
function station_scope($user) {
  $s = station_scope_raw($user);
  /* a station no longer worked is never the one being looked at */
  if ($s !== '' && in_array($s, perf_excluded_stations(open_month()), true)) {
    return strtoupper(trim(setting_get('home_station', 'ARUSHA')));
  }
  return $s;
}
function station_scope_raw($user) {
  if (is_manager($user)) return strtoupper(trim(setting_get('view_station', setting_get('home_station', 'ARUSHA'))));
  /*
   * A FIELD USER IS PINNED TO HIS OWN STATION.
   *
   * This used to return the ONE global home_station for every officer, so the
   * per-user station on his account was decoration: a Manyara officer read
   * Arusha's agent list - names, phones, physical locations, high-earner bands
   * - and Arusha read his. There was no segregation between field users at all,
   * only the appearance of it.
   *
   * Uppercased because agent stations are stored uppercase while the account
   * column is typed by hand ("Arusha"); comparing the two raw matched nothing.
   * An officer with no station set still falls back to the office default
   * rather than being shown an empty app.
   */
  $own = strtoupper(trim((string)(isset($user['station']) ? $user['station'] : '')));
  return $own !== '' ? $own : strtoupper(trim(setting_get('home_station', 'ARUSHA')));
}

/* ================= THE TWO OFFICE WORKBOOKS (v2.6) ====================
 *
 * The withdraw campaign and the inactive list are the two files the office
 * builds by hand every month. Both are already in here - the targets come
 * off the performance file, the statuses off the baseline, the transactions
 * off the bank's own daily files - so both are built here and come out of
 * Downloads finished.
 */

/* every officer's display name, by username */
function user_names_map() {
  $n = array();
  foreach (db()->query('SELECT username, name FROM users')->fetchAll() as $r) $n[$r['username']] = $r['name'];
  return $n;
}
/* Who holds each agent this month: his branch's officer first - the office's
 * own decision - then whoever served him, then his base row. */
function agent_owner_map($month) {
  $own = array();
  $bq = db()->prepare('SELECT agent_id, bdo FROM base WHERE month = ?');
  $bq->execute(array($month));
  foreach ($bq->fetchAll() as $r) $own[(int)$r['agent_id']] = $r['bdo'];
  $sq = db()->prepare('SELECT agent_id, bdo FROM agent_month_kpi WHERE month = ? AND kpi = "served"');
  $sq->execute(array($month));
  foreach ($sq->fetchAll() as $r) $own[(int)$r['agent_id']] = $r['bdo'];
  return $own;
}
/* the officer a row belongs to, or '' for nobody */
function row_owner($branch, $agentId, $own) {
  $b = branch_owner($branch);
  if ($b !== '') return $b;
  $b = isset($own[$agentId]) ? $own[$agentId] : '';
  return ($b === 'unassigned' || $b === 'partners') ? '' : $b;
}

/* The campaign bonus per agent: the newest file of the month that carried
 * one, else the figure standing on the agent. */
function bonus_map($month) {
  $out = array();
  try {
    $q = db()->prepare("SELECT s.agent_id, s.bonus b FROM service_history s
                        JOIN (SELECT agent_id, MAX(id) mid FROM service_history
                              WHERE month = ? AND bonus > 0 GROUP BY agent_id) m ON m.mid = s.id");
    $q->execute(array($month));
    foreach ($q->fetchAll() as $r) $out[(int)$r['agent_id']] = (int)$r['b'];
  } catch (Exception $e) { /* v42 not applied yet */ }
  try {
    foreach (db()->query('SELECT id, bonus_base FROM agents WHERE bonus_base > 0')->fetchAll() as $r) {
      $id = (int)$r['id'];
      if (!isset($out[$id])) $out[$id] = (int)$r['bonus_base'];
    }
  } catch (Exception $e) { /* v42 not applied yet */ }
  return $out;
}

/*
 * THE LAST DAY EACH AGENT TRANSACTED, from both places that know.
 *
 * The office's own file carries the column where it has it, and it reaches
 * back before this app did. The bank's daily files only start the day CRDB
 * Daily went live, but from that day they are exact. Whichever is the later
 * day wins, and the row says which one it was.
 */
function last_txn_map() {
  $out = array();
  try {
    $q = db()->query("SELECT id, acc, DATE_FORMAT(last_txn, '%Y-%m-%d') d FROM agents WHERE last_txn IS NOT NULL");
    foreach ($q->fetchAll() as $r) $out[(int)$r['id']] = array('d' => (string)$r['d'], 'src' => 'file');
  } catch (Exception $e) { /* v42 not applied yet */ }
  try {
    $bank = array();
    foreach (db()->query("SELECT acc, MAX(day) d FROM crdb_daily WHERE vol > 0 GROUP BY acc")->fetchAll() as $r) {
      $bank[(string)$r['acc']] = (string)$r['d'];
    }
    if ($bank) {
      foreach (db()->query('SELECT id, acc FROM agents')->fetchAll() as $r) {
        $id = (int)$r['id'];
        $d = isset($bank[(string)$r['acc']]) ? $bank[(string)$r['acc']] : '';
        if ($d === '') continue;
        if (!isset($out[$id]) || $d > $out[$id]['d']) $out[$id] = array('d' => $d, 'src' => 'crdb');
      }
    }
  } catch (Exception $e) { /* no bank files yet */ }
  return $out;
}

/* AGENT WITHDRAW PROGRESS: every agent the campaign has given a target. */
function accel_sheet_build($u, $month) {
  $accel = accel_map($month, null);
  $own = agent_owner_map($month);
  $names = user_names_map();
  $bonus = bonus_map($month);
  $station = station_scope($u);
  $rows = array();
  $q = db()->query('SELECT id, acc, name, branch, station FROM agents ORDER BY name, acc');
  foreach ($q->fetchAll() as $r) {
    $id = (int)$r['id'];
    if (!isset($accel[$id])) continue;
    if ($station !== '' && strtoupper((string)$r['station']) !== $station) continue;
    $b = row_owner($r['branch'], $id, $own);
    $rows[] = array(
      'acc' => (string)$r['acc'], 'name' => (string)$r['name'], 'branch' => (string)$r['branch'],
      'bdo' => $b, 'bdoName' => $b === '' ? 'UN-ALLOCATED' : strtoupper(isset($names[$b]) ? $names[$b] : $b),
      'target' => (int)$accel[$id]['target'], 'txn' => (int)$accel[$id]['txn'],
      'bonus' => isset($bonus[$id]) ? (int)$bonus[$id] : 0
    );
  }
  $done = 0; $tTarget = 0; $tTxn = 0; $tBonus = 0;
  foreach ($rows as $r) {
    $tTarget += $r['target']; $tTxn += $r['txn']; $tBonus += $r['bonus'];
    if ($r['txn'] >= $r['target']) $done++;
  }
  return array('month' => $month, 'monthName' => date('F Y', strtotime($month . '-01')), 'generated' => date('j M Y, H:i'),
               'rows' => $rows, 'done' => $done,
               'totals' => array('target' => $tTarget, 'txn' => $tTxn, 'bonus' => $tBonus),
               'hasBonus' => $tBonus > 0);
}

/*
 * INACTIVE AND AT-RISK AGENTS.
 *
 * AT RISK is the office's own rule: an agent still ACTIVE who, by the end of
 * this month, will have gone 30 days without a transaction. So the line is
 * drawn 30 days back from the last day of the month, and everyone whose last
 * transaction is on or before it is on the list while there is still time to
 * go and see him.
 */
function inactive_sheet_build($u, $month) {
  $own = agent_owner_map($month);
  $names = user_names_map();
  $last = last_txn_map();
  $station = station_scope($u);
  $monthEnd = date('Y-m-t', strtotime($month . '-01'));
  $cut = date('Y-m-d', strtotime($monthEnd . ' -30 days'));
  $today = date('Y-m-d');
  $asOf = $today > $monthEnd ? $monthEnd : $today;

  $served = array(); $visited = array();
  $kq = db()->prepare('SELECT agent_id, kpi FROM agent_month_kpi WHERE month = ? AND kpi IN ("served","visit")');
  $kq->execute(array($month));
  foreach ($kq->fetchAll() as $r) {
    if ($r['kpi'] === 'served') $served[(int)$r['agent_id']] = true; else $visited[(int)$r['agent_id']] = true;
  }

  $rows = array(); $tally = array();
  $q = db()->query('SELECT id, acc, name, phone, branch, station, act_current, act_prev FROM agents ORDER BY branch, name');
  foreach ($q->fetchAll() as $r) {
    $id = (int)$r['id'];
    if ($station !== '' && strtoupper((string)$r['station']) !== $station) continue;
    $now = strtoupper(trim((string)$r['act_current']));
    $prev = strtoupper(trim((string)$r['act_prev']));
    $lt = isset($last[$id]) ? $last[$id]['d'] : '';
    $quiet = $lt !== '' && $lt <= $cut;
    $cat = '';
    if ($now === 'INACTIVE') $cat = ($prev === 'INACTIVE') ? 'STILL INACTIVE' : 'TURNED INACTIVE';
    elseif ($lt === '' && $now === '') $cat = 'NO RECORD';
    elseif ($quiet) $cat = 'AT RISK';
    if ($cat === '') continue;
    $b = row_owner($r['branch'], $id, $own);
    $days = $lt === '' ? null : (int)floor((strtotime($asOf) - strtotime($lt)) / 86400);
    $rows[] = array(
      'acc' => (string)$r['acc'], 'name' => (string)$r['name'], 'phone' => (string)$r['phone'],
      'branch' => (string)$r['branch'],
      'bdo' => $b, 'bdoName' => $b === '' ? 'UN-ALLOCATED' : strtoupper(isset($names[$b]) ? $names[$b] : $b),
      'prevStatus' => $prev === '' ? '-' : $prev, 'nowStatus' => $now === '' ? '-' : $now,
      'lastTxn' => $lt, 'lastSrc' => $lt === '' ? '' : $last[$id]['src'],
      'days' => $days, 'category' => $cat,
      'served' => isset($served[$id]), 'visited' => isset($visited[$id])
    );
    $tally[$cat] = (isset($tally[$cat]) ? $tally[$cat] : 0) + 1;
  }
  /* The office reads this list a category at a time, and inside a category
   * the oldest silence first. Same order on every sheet. */
  usort($rows, function ($a, $b) {
    if ($a['category'] !== $b['category']) return strcmp($a['category'], $b['category']);
    if ($a['branch'] !== $b['branch']) return strcmp($a['branch'], $b['branch']);
    $ad = $a['lastTxn'] === '' ? '9999' : $a['lastTxn'];
    $bd = $b['lastTxn'] === '' ? '9999' : $b['lastTxn'];
    if ($ad !== $bd) return strcmp($ad, $bd);
    return strcmp($a['name'], $b['name']);
  });
  $prevMonth = date('M', strtotime($month . '-01 -1 month'));
  return array('month' => $month, 'monthName' => date('F Y', strtotime($month . '-01')), 'generated' => date('j M Y, H:i'),
               'prevLabel' => strtoupper($prevMonth) . ' STATUS', 'asOf' => $asOf, 'cut' => $cut,
               'rows' => $rows, 'tally' => $tally);
}

/*
 * ================= THE OFFICE'S OWN COPY (v2.7) =================
 *
 * Two things in this app exist nowhere else. The receipt photos under
 * uploads/proofs are the evidence behind every tick an officer claimed, and
 * the database is everything else - agents, marks, uploads, scores, months,
 * users. Neither is in the code repository, so a deploy cannot bring them
 * back, and both sit on one hosting account. A backup nobody has ever taken
 * is not a backup, so the office can take its own, from the Downloads window,
 * whenever it likes.
 *
 * Both files are built by hand: this host has neither mysqldump nor the zip
 * extension, and waiting for them would have meant no backup at all.
 */

/* ---------- a store-only ZIP, written straight to the browser ----------
 * Receipt photos are JPEG already - squeezing them again buys nothing and
 * costs the whole file in memory, so every entry is stored as it lies. That
 * also means every size is known before a byte is sent, which is how the
 * browser can show a real progress bar and know it got the whole file. */
function zip_dos_time($ts) {
  $t = getdate($ts > 315532800 ? $ts : 315532800);   /* zip cannot say "before 1980" */
  return array(
    (($t['hours'] << 11) | ($t['minutes'] << 5) | (int)($t['seconds'] / 2)) & 0xFFFF,
    ((($t['year'] - 1980) << 9) | ($t['mon'] << 5) | $t['mday']) & 0xFFFF
  );
}
function zip_entry_text($name, $text) {
  return array('name' => $name, 'text' => (string)$text, 'path' => '',
               'size' => strlen((string)$text),
               'crc' => strrev(hash('crc32b', (string)$text, true)), 'ts' => time());
}
function zip_entry_file($name, $path) {
  return array('name' => $name, 'text' => null, 'path' => $path,
               'size' => (int)filesize($path),
               'crc' => strrev(hash_file('crc32b', $path, true)), 'ts' => (int)filemtime($path));
}
/* exactly how long the finished archive will be */
function zip_total_bytes($entries) {
  $n = 22;                                    /* end-of-directory record */
  foreach ($entries as $e) $n += 30 + 46 + 2 * strlen($e['name']) + $e['size'];
  return $n;
}
function zip_stream($entries) {
  $cd = ''; $at = 0;
  foreach ($entries as $e) {
    $td = zip_dos_time($e['ts']);
    $nm = $e['name'];
    echo "PK\x03\x04" . pack('v', 20) . pack('v', 0x0800) . pack('v', 0)
       . pack('v', $td[0]) . pack('v', $td[1]) . $e['crc']
       . pack('V', $e['size']) . pack('V', $e['size'])
       . pack('v', strlen($nm)) . pack('v', 0) . $nm;
    if ($e['path'] !== '') { readfile($e['path']); } else { echo $e['text']; }
    flush();
    $cd .= "PK\x01\x02" . pack('v', 20) . pack('v', 20) . pack('v', 0x0800) . pack('v', 0)
         . pack('v', $td[0]) . pack('v', $td[1]) . $e['crc']
         . pack('V', $e['size']) . pack('V', $e['size'])
         . pack('v', strlen($nm)) . pack('v', 0) . pack('v', 0)
         . pack('v', 0) . pack('v', 0) . pack('V', 0) . pack('V', $at) . $nm;
    $at += 30 + strlen($nm) + $e['size'];
  }
  echo $cd . "PK\x05\x06" . pack('v', 0) . pack('v', 0)
     . pack('v', count($entries)) . pack('v', count($entries))
     . pack('V', strlen($cd)) . pack('V', $at) . pack('v', 0);
  flush();
}
/* a name a Windows machine will accept, in a folder tree anybody can read */
function zip_safe_part($s) {
  $s = preg_replace('/[\\\\\/:*?"<>|\x00-\x1F]/', ' ', (string)$s);
  $s = trim(preg_replace('/\s+/', ' ', $s));
  if ($s === '') $s = '-';
  return mb_substr($s, 0, 60);
}

/* ---------- the database, as SQL anybody can restore ----------
 * One transaction for the whole dump, so every table is read from the same
 * instant: a copy stitched together from four different moments is not a copy
 * of anything that ever existed. */
function sql_dump_stream() {
  $pdo = db();
  $tables = array();
  foreach ($pdo->query('SHOW FULL TABLES WHERE Table_type = "BASE TABLE"')->fetchAll(PDO::FETCH_NUM) as $r) {
    $tables[] = $r[0];
  }
  sort($tables);
  echo "-- IMANI SUPERDEALER - the whole database, one file\n";
  echo '-- taken ' . date('Y-m-d H:i:s') . ', app version ' . APP_VERSION . ', ' . count($tables) . " tables\n";
  echo "--\n-- To put it back:   mysql -u USER -p DATABASE < this file\n";
  echo "-- Everything is dropped and rebuilt, so restore into an EMPTY database\n";
  echo "-- unless you mean to overwrite what is there.\n--\n";
  echo "SET NAMES utf8mb4;\n";
  echo "SET FOREIGN_KEY_CHECKS = 0;\n";
  echo "SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';\n\n";
  flush();
  try { $pdo->exec('SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ'); } catch (Exception $e) {}
  $inTx = false;
  try { $pdo->exec('START TRANSACTION'); $inTx = true; } catch (Exception $e) {}
  foreach ($tables as $t) {
    $ct = $pdo->query('SHOW CREATE TABLE `' . str_replace('`', '', $t) . '`')->fetch(PDO::FETCH_NUM);
    echo "--\n-- " . $t . "\n--\n";
    echo 'DROP TABLE IF EXISTS `' . $t . "`;\n" . $ct[1] . ";\n";
    flush();
    $off = 0;
    while (true) {
      $rows = $pdo->query('SELECT * FROM `' . str_replace('`', '', $t) . '` LIMIT 400 OFFSET ' . $off)
                  ->fetchAll(PDO::FETCH_ASSOC);
      $n = count($rows);
      if (!$n) break;
      $cols = array_keys($rows[0]);
      $vals = array();
      foreach ($rows as $r) {
        $one = array();
        foreach ($cols as $c) $one[] = $r[$c] === null ? 'NULL' : $pdo->quote((string)$r[$c]);
        $vals[] = '(' . implode(',', $one) . ')';
      }
      echo 'INSERT INTO `' . $t . '` (`' . implode('`,`', $cols) . "`) VALUES\n"
         . implode(",\n", $vals) . ";\n";
      flush();
      if ($n < 400) break;
      $off += 400;
    }
    echo "\n";
  }
  if ($inTx) { try { $pdo->exec('COMMIT'); } catch (Exception $e) {} }
  echo "SET FOREIGN_KEY_CHECKS = 1;\n";
  echo "-- end of copy\n";
  flush();
}

/* Every receipt photo this app holds, with the mark it belongs to. Returns
 * rows in the order they should appear in the archive. */
function proof_rows($month) {
  $sql = 'SELECT k.month, k.bdo, k.kpi, k.proof, k.proof_note, k.at,
                 a.acc, a.name AS agent_name, a.branch
          FROM agent_month_kpi k LEFT JOIN agents a ON a.id = k.agent_id
          WHERE k.proof <> ""';
  $vals = array();
  if ($month !== '') { $sql .= ' AND k.month = ?'; $vals[] = $month; }
  $sql .= ' ORDER BY k.month, k.bdo, a.name';
  $q = db()->prepare($sql);
  $q->execute($vals);
  return $q->fetchAll();
}
/* what is actually on disk, and what it weighs */
function proofs_on_disk() {
  $dir = dirname(__DIR__) . '/uploads/proofs';
  $out = array('dir' => $dir, 'files' => 0, 'bytes' => 0, 'names' => array());
  if (!is_dir($dir)) return $out;
  $dh = @opendir($dir);
  if (!$dh) return $out;
  while (($f = readdir($dh)) !== false) {
    if ($f === '.' || $f === '..') continue;
    $p = $dir . '/' . $f;
    if (!is_file($p)) continue;
    $out['files']++;
    $out['bytes'] += (int)filesize($p);
    $out['names'][$f] = true;
  }
  closedir($dh);
  return $out;
}
/* one line of a spreadsheet-safe CSV: quotes doubled, a leading = or + made
 * harmless so Excel never treats an agent's note as a formula */
function csv_line($cells) {
  $out = array();
  foreach ($cells as $c) {
    $s = (string)$c;
    if ($s !== '' && strpos('=+-@', $s[0]) !== false) $s = "'" . $s;
    $out[] = '"' . str_replace('"', '""', $s) . '"';
  }
  return implode(',', $out);
}
