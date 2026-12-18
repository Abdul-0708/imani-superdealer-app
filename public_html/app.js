/* IMANI SUPERDEALER - front-end SPA (PHP backend, session auth). */
(function () {
  'use strict';

  /* Must match APP_VERSION in lib/helpers.php. If they differ, only SOME files
   * were uploaded - the app says so loudly instead of behaving strangely. */
  var APP_VERSION = '2.13.0';

  var state = { user: null, perms: {}, tab: 'dashboard', month: null, months: [], openMonth: null, agentPage: 1, agentPer: 50, _agentSeq: 0, _roles: [], _permMatrix: {}, _permRole: 'om' };

  /* ---------------- language (EN / Swahili) ----------------
   * Technical terms stay as they are (KPI, acc, name, phone, branch, Served,
   * Visit, APK, Active, float...). Only interface wording is translated. */
  var LANG = localStorage.getItem('imani_lang') === 'sw' ? 'sw' : 'en';
  var SW = {
    'Dashboard': 'Dashibodi',
    'My Agent Base': 'Base ya Wakala Wangu',
    'Daily Report': 'Ripoti ya Siku',
    'Agents': 'Mawakala',
    'All Agents': 'Mawakala Wote',
    'Weekly Upload': 'Upakiaji wa Wiki',
    'Monthly Targets': 'Malengo ya Mwezi',
    'Commission & Months': 'Kamisheni na Miezi',
    'Reports & Ranks': 'Ripoti na Viwango',
    'Admin': 'Usimamizi',
    'Sign out': 'Toka',
    'Password': 'Nenosiri',
    'Light': 'Mwanga',
    'Dark': 'Giza',
    'Sign in': 'Ingia',
    'Username': 'Jina la mtumiaji',
    'Welcome back': 'Karibu tena',
    'Sign in with your BDO or OM account.': 'Ingia kwa akaunti yako ya BDO au OM.',
    'Every agent in your branch, in one place.': 'Kila wakala wa tawi lako, mahali pamoja.',
    'Serve, visit and wake agents, and see where you stand this month.': 'Hudumia, tembelea na amsha mawakala, na uone ulipo mwezi huu.',
    'Business Management Platform': 'Mfumo wa Usimamizi wa Biashara',
    'Search (live)': 'Tafuta (papo hapo)',
    'Show': 'Onyesha',
    'Clear': 'Futa',
    'Load': 'Pakia',
    'Month': 'Mwezi',
    'Send report': 'Tuma ripoti',
    'Save report': 'Hifadhi ripoti',
    'My reports this month': 'Ripoti zangu mwezi huu',
    'My Performance': 'Utendaji Wangu',
    'Performance trend': 'Mwenendo wa utendaji',
    'Messages from management': 'Ujumbe kutoka kwa Uongozi',
    'Report date (today or up to 2 days back)': 'Tarehe ya ripoti (leo au hadi siku 2 nyuma)',
    'Total float served': 'Jumla ya float iliyohudumiwa',
    'Agents visited': 'Mawakala waliotembelewa',
    'Inactive waked': 'Walioamshwa (inactive)',
    'APK updated': 'APK zilizosasishwa',
    'Report float shortage': 'Ripoti upungufu wa float',
    'Priority': 'Kipaumbele',
    'New': 'Mpya',
    'Total Base': 'Jumla ya Base',
    'My Served': 'Nilizohudumia',
    'Priority to serve': 'Kipaumbele cha kuhudumia',
    'Agents - mark KPIs': 'Mawakala - weka KPI',
    'Level': 'Ngazi',
    'Status': 'Hali',
    'Date': 'Tarehe',
    'Target Attainment': 'Ufikiaji wa Malengo',
    'Achievement': 'Ufanisi',
    'Open Daily Report': 'Fungua Ripoti ya Siku',
    'Send today\'s KPI numbers from the': 'Tuma idadi za KPI za leo kupitia',
    'served last month': 'waliohudumiwa mwezi uliopita',
    'Total': 'Jumla',
    'tap a KPI to mark it done. A KPI already done by a colleague shows their name and cannot be repeated.':
      'gusa KPI kuikamilisha. KPI iliyokwisha fanywa na mwenzako inaonyesha jina lake na haiwezi kurudiwa.',
    'Type only FLOAT and APK here. Serving, visits and activeness are done on the agent list - find the agent, tap his chip and confirm, so we know which agent was handled by which BDO.':
      'Andika FLOAT na APK tu hapa. Kuhudumia, visits na activeness hufanywa kwenye orodha ya mawakala - mtafute wakala, gusa chip yake na uthibitishe, ili tujue wakala gani alishughulikiwa na BDO yupi.',
    'Serving, visits and activeness: use the agent list, not this form.':
      'Kuhudumia, visits na activeness: tumia orodha ya mawakala, si fomu hii.',
    'Open agent list': 'Fungua orodha ya mawakala',
    'Confirm?': 'Thibitisha?',
    'No connection - check your internet and try again': 'Hakuna mtandao - angalia intaneti yako kisha ujaribu tena',
    'Wake': 'Amsha',
    'Take a photo of the agent\'s TRANSACTION RECEIPTS as proof he is transacting again. Management can open it from his chip.':
      'Piga picha ya RISITI ZA MIAMALA ya wakala kama uthibitisho kwamba anafanya miamala tena. Uongozi unaweza kuifungua kwenye chip yake.',
    'Receipt photo': 'Picha ya risiti',
    'Take photo': 'Piga picha',
    'Choose from gallery': 'Chagua kwenye ghala la picha',
    'Take the receipt photo now, or attach one already saved on your phone.':
      'Piga picha ya risiti sasa, au ambatanisha iliyoko kwenye simu yako.',
    'Save proof & wake': 'Hifadhi uthibitisho & amsha',
    'Take the receipt photo first': 'Piga picha ya risiti kwanza',
    'Receipt proof': 'Uthibitisho wa risiti',
    'Close': 'Funga',
    'Cancel': 'Ghairi',
    'That file is not a photo': 'Faili hilo si picha',
    'Recruit new agent': 'Sajili wakala mpya',
    'Fill the new agent\'s details - he joins your base as NEW + ACTIVE and counts in your Activeness.':
      'Jaza taarifa za wakala mpya - anaingia kwenye base yako kama MPYA + ACTIVE na anahesabika kwenye Activeness yako.',
    'Save new agent': 'Hifadhi wakala mpya',
    'Agent added - counted in your Activeness': 'Wakala ameongezwa - amehesabika kwenye Activeness yako',
    'No photo? Confirm by words - how are you SURE he transacted?': 'Huna picha? Thibitisha kwa maneno - una uhakika gani kwamba alifanya miamala?',
    'e.g. I saw his float statement at the branch today': 'mf. Nimeona taarifa yake ya float tawini leo',
    'Last tx': 'Muamala wa mwisho',
    'Last month': 'Mwezi uliopita',
    'Now': 'Sasa',
    'days ago': 'siku zilizopita',
    'WON\'T RETURN': 'HATARUDI',
    'Won\'t return': 'Hatarudi',
    'Undo won\'t-return': 'Ondoa hatarudi',
    'Only mark this if you CONTACTED the agent and he CONFIRMED he will not return to work. He goes on the deletion-discussion list the OM can download.':
      'Weka alama hii tu kama ULIWASILIANA na wakala na AKATHIBITISHA kwamba hatarudi kazini. Anaingia kwenye orodha ya majadiliano ya kufutwa ambayo OM anaweza kupakua.',
    'Note (what did he say?)': 'Maelezo (alisema nini?)',
    'e.g. moved to Dodoma, sold the POS': 'mf. amehamia Dodoma, ameuza POS',
    'Mark won\'t return': 'Weka hatarudi',
    'Marked - on the deletion-discussion list': 'Imewekwa - yupo kwenye orodha ya majadiliano ya kufutwa',
    'Removed from the won\'t-return list': 'Ameondolewa kwenye orodha ya hatarudi',
    'Recruitment pipeline': 'Mchakato wa usajili',
    'New agent form': 'Fomu ya wakala mpya',
    'New agent form (stage 1)': 'Fomu ya wakala mpya (hatua 1)',
    'The form is submitted at the branch and held by the BANK CHAMPION. It moves: audit -> approved -> paid & POS -> acc + location (becomes a real agent, counted in your Activeness).':
      'Fomu inawasilishwa tawini na kushikiliwa na BANK CHAMPION. Inapita: ukaguzi -> kuidhinishwa -> kulipa & POS -> acc + mahali (anakuwa wakala kamili, anahesabika kwenye Activeness yako).',
    'Save form': 'Hifadhi fomu',
    'Form saved - stage 1': 'Fomu imehifadhiwa - hatua 1',
    'Passed bank audit?': 'Amepita ukaguzi wa benki?',
    'Approved?': 'Ameidhinishwa?',
    'Paid & POS assigned?': 'Amelipa & amepewa POS?',
    'Fill acc & location': 'Jaza acc & mahali',
    'Finish: make him a real agent': 'Malizia: mfanye wakala kamili',
    'paid and POS assigned. Fill his acc number and physical location; he becomes ACTIVE and counts in your Activeness.':
      'amelipa na amepewa POS. Jaza namba yake ya acc na mahali alipo; anakuwa ACTIVE na anahesabika kwenye Activeness yako.',
    'Create agent': 'Tengeneza wakala',
    'Agent created - counted in your Activeness': 'Wakala ametengenezwa - amehesabika kwenye Activeness yako',
    'Moved to stage': 'Amehamia hatua',
    'No forms yet - tap "New agent form" to start one.': 'Hakuna fomu bado - gusa "Fomu ya wakala mpya" kuanza.',
    'Recruit': 'Msajiliwa',
    'Stages': 'Hatua',
    'DONE': 'IMEKAMILIKA',
    'GOOD MORNING': 'HABARI ZA ASUBUHI',
    'Good morning': 'Habari za asubuhi',
    'Filters': 'Vichujio',
    'Good afternoon': 'Habari za mchana',
    'Good evening': 'Habari za jioni',
    'Office achievement': 'Mafanikio ya ofisi',
    'Weighted by the office monthly targets': 'Kwa uzito wa malengo ya ofisi ya mwezi',
    'of the variable commission is released': 'ya kamisheni inayobadilika inatolewa',
    'nothing released below 50%': 'hakuna kinachotolewa chini ya 50%',
    'Set this month\'s targets first': 'Weka malengo ya mwezi huu kwanza',
    'Weighted, flagged claims left out': 'Kwa uzito, madai yenye alama hayahesabiwi',
    'GOOD AFTERNOON': 'HABARI ZA MCHANA',
    'GOOD EVENING': 'HABARI ZA JIONI',
    'WELCOME': 'KARIBU',
    'Messages': 'Ujumbe',
    'Your box': 'Sanduku lako',
    'Newest first. Reply to the sender, or delete a message from your own box once read.':
      'Mpya kwanza. Jibu aliyetuma, au futa ujumbe kwenye sanduku lako baada ya kuusoma.',
    'Reply': 'Jibu',
    'Reply to': 'Jibu kwa',
    'Your reply': 'Jibu lako',
    'Send reply': 'Tuma jibu',
    'Reply sent': 'Jibu limetumwa',
    'Delete for me': 'Futa kwangu',
    'Message removed from your inbox': 'Ujumbe umeondolewa kwenye sanduku lako',
    'No messages yet.': 'Hakuna ujumbe bado.',
    'everyone': 'wote',
    'to you': 'kwako',
    'to management': 'kwa uongozi',
    'MARKET FEEDBACK': 'MREJESHO WA SOKO',
    'REPLY': 'JIBU',
    'Market feedback - complaints, opinions, suggestions': 'Mrejesho wa soko - malalamiko, maoni na mapendekezo',
    'What you face in the market goes straight to your team leader and the operational manager.':
      'Unachokutana nacho sokoni kinaenda moja kwa moja kwa kiongozi wa timu na meneja wa uendeshaji.',
    'e.g. agents in Kaloleni complain about float delays...': 'mf. mawakala wa Kaloleni wanalalamika kuchelewa kwa float...',
    'Send to management': 'Tuma kwa uongozi',
    'Sent to your team leader and the OM': 'Imetumwa kwa kiongozi wa timu na OM',
    'My route plan today': 'Mpango wangu wa njia leo',
    'Write the places you are going to visit BEFORE 10:00 EAT. Your team leader approves it.':
      'Andika sehemu utakazotembelea KABLA ya saa nne asubuhi (10:00 EAT). Kiongozi wa timu ataidhinisha.',
    'e.g. Kaloleni -> Sakina -> Njiro, then HYDOM branch': 'mf. Kaloleni -> Sakina -> Njiro, kisha tawi la HYDOM',
    'Send route plan': 'Tuma mpango wa njia',
    'Update plan': 'Sasisha mpango',
    'Resend plan': 'Tuma tena mpango',
    'waiting for your team leader': 'inasubiri kiongozi wa timu',
    'Route plans close at 10:00 EAT - ask your team leader to assign one.':
      'Mipango ya njia inafungwa saa nne asubuhi - muombe kiongozi wa timu akupangie.',
    'Route plan sent - waiting for your team leader': 'Mpango wa njia umetumwa - unasubiri kiongozi wa timu',
    'CLOSED': 'IMEFUNGWA',
    'My report days': 'Siku zangu za ripoti',
    'Your report days and the top performers': 'Siku zako za ripoti na wanaoongoza',
    'Top performing - weighted score': 'Wanaoongoza - alama ya uzito',
    'Weighted score': 'Alama ya uzito',
    'on time': 'kwa wakati',
    'Everything': 'Kila kitu',
    'Any': 'Yoyote',
    'High-earner list': 'Orodha ya mapato',
    'Wake sleeping agents and recruit new ones - both build the SAME Activeness KPI this month.':
      'Amsha mawakala waliolala na sajili wapya - vyote vinajenga KPI ILE ILE ya Activeness mwezi huu.',
    'Recruit a new agent': 'Sajili wakala mpya',
    'A brand-new agent you bring in counts in your Activeness exactly like waking a sleeping one.':
      'Wakala mpya unayemleta anahesabika kwenye Activeness yako sawa kabisa na kumuamsha aliyelala.',
    'the agents you served - finish their other KPIs right here':
      'mawakala uliowahudumia - maliza KPI zao nyingine hapa hapa',
    'My agents': 'Mawakala wangu',
    'High earners': 'Wenye mapato makubwa',
    'Nothing here yet': 'Bado hakuna kitu hapa',
    'Agents join this list the moment you serve them on the Agents tab.':
      'Mawakala wanaingia kwenye orodha hii mara tu unapowahudumia kwenye kichupo cha Mawakala.',
    'name, acc, branch, location, LIST A...': 'jina, acc, tawi, mahali, ORODHA A...',
    'High earners I served': 'Wenye mapato makubwa niliowahudumia',
    'How valuable your serving was - by high-earner list.': 'Thamani ya kuhudumia kwako - kwa orodha ya mapato.',
    'High total': 'Jumla kubwa',
    'Today': 'Leo',
    'This week': 'Wiki hii',
    'This month': 'Mwezi huu',
    'Messages from administration': 'Ujumbe kutoka utawalani',
    'Open Messages': 'Fungua Ujumbe',
    'No targets set yet.': 'Bado hakuna malengo yaliyowekwa.',
    'GOING BACKWARDS': 'INARUDI NYUMA',
    'Type only FLOAT here. Every other KPI is ticked on the agent itself, so we always know which agent was handled by whom.':
      'Andika FLOAT tu hapa. KPI nyingine zote zinawekwa kwa wakala mwenyewe, ili tujue nani alishughulikiwa na nani.',
    'Serving, visits, APK and activeness: tick them on the agent, not here.':
      'Kuhudumia, visits, APK na activeness: ziweke kwa wakala, si hapa.',
    'Tick the places you will visit - they fill the route below.':
      'Chagua sehemu utakazotembelea - zitajaza njia hapa chini.',
    'Save a place for next time': 'Hifadhi sehemu kwa mara nyingine',
    'Save place': 'Hifadhi sehemu',
    'Place saved': 'Sehemu imehifadhiwa',
    'Type the place name': 'Andika jina la sehemu',
    'e.g. Kaloleni': 'mf. Kaloleni',
    'From day': 'Kuanzia siku',
    'To day': 'Hadi siku',
    'All agents': 'Mawakala wote',
    'Every agent, one sheet per BDO': 'Kila wakala, ukurasa mmoja kwa kila BDO',
    'agents exported - one sheet per BDO': 'mawakala wamepakuliwa - ukurasa mmoja kwa kila BDO',
    'No agents to export': 'Hakuna mawakala wa kupakua',
    'Flags against me': 'Alama dhidi yangu',
    'need your answer': 'zinahitaji jibu lako',
    'all answered': 'zote zimejibiwa',
    'All KPI': 'KPI zote',
    'total': 'jumla',
    'No flags on this KPI.': 'Hakuna alama kwenye KPI hii.',
    'When I did it': 'Nilipofanya',
    'flagged': 'imewekewa alama',
    /* KPI names (Served / Visit / APK / Activeness) stay in English by request */
    'Live work today - whole team': 'Kazi mubashara leo - timu nzima',
    'view only': 'kuangalia tu',
    'What everyone ticked inside the chosen time window (EAT). You can watch it, not download it.':
      'Kila kilichowekwa alama ndani ya muda uliochagua (EAT). Unaweza kuangalia, huwezi kupakua.',
    'Only management can download the live board': 'Ni menejimenti pekee wanaoweza kupakua bodi ya mubashara',
    'Attach the receipt photo of what he transacted as your proof of serving.':
      'Ambatanisha picha ya risiti ya alichofanya kama uthibitisho wa kumhudumia.',
    'The file says the PARTNER served this agent': 'Faili linasema MSHIRIKA ndiye alimhudumia wakala huyu',
    'You can still claim him if the visit was yours, but the receipt photo is compulsory and your OM is told so he can decide.':
      'Bado unaweza kumdai kama ziara ilikuwa yako, lakini picha ya risiti ni lazima na OM wako ataarifiwa ili aamue.',
    'Grow my round': 'Kuza mzunguko wangu',
    'No BDOs with a round this month.': 'Hakuna BDO mwenye mzunguko mwezi huu.',
    'across every BDO': 'kwa kila BDO',
    'Open the BDO first': 'Fungua BDO kwanza',
    'Proof rules for this BDO': 'Sheria za uthibitisho kwa BDO huyu',
    /* the office result's own cards - every word on them, so the screen does
     * not read half in Swahili and half in English */
    'Performance for': 'Utendaji wa',
    'target': 'lengo',
    'weight': 'uzito',
    'Float served': 'Float iliyotolewa',
    'Net active': 'Walioongezeka (halisi)',
    'Txn acceleration': 'Kuongeza miamala',
    'Total agents': 'Mawakala wote',
    'woken': 'walioamshwa',
    'lost': 'waliopotea',
    'agents at their withdraw target': 'mawakala waliofikia lengo lao la kutoa fedha',
    /* the till picture: one day or the month, and which tills are on it */
    'The month so far': 'Mwezi hadi sasa',
    'Yesterday only': 'Jana pekee',
    'Which tills go on the picture': 'Till zipi ziwe kwenye picha',
    'tills on the picture': 'till ziko kwenye picha',
    'List every agent each till served': 'Orodhesha kila wakala kila till ilimhudumia',
    'Too many for one picture': 'Ni wengi mno kwa picha moja',
    'agents across': 'mawakala katika',
    'tills. Pick fewer tills, or turn the agent list off.': 'till. Chagua till chache, au zima orodha ya mawakala.',
    /* MY VISITS - a field officer's own page, so it is his language first */
    'My Visits': 'Ziara Zangu',
    'Every agent you have visited, and the ones still to go. A visit you tick is yours: an office file can add to this, never take it off.':
      'Kila wakala uliyemtembelea, na waliobaki. Ziara unayoiweka ni yako: faili la ofisi linaweza kuongeza, haliwezi kuiondoa.',
    'Visits this month': 'Ziara za mwezi huu',
    'more to reach 100%': 'zaidi kufikia 100%',
    'Target reached': 'Lengo limefikiwa',
    'No visit target set for you this month': 'Huna lengo la ziara mwezi huu',
    'agents in your branches': 'mawakala katika matawi yako',
    'Visits are not being scored this month.': 'Ziara hazipimwi mwezi huu.',
    'This month is closed - nothing here can change now.': 'Mwezi huu umefungwa - hakuna kinachoweza kubadilika sasa.',
    'visits since you started': 'ziara tangu ulipoanza',
    'Still to visit': 'Waliobaki kutembelewa',
    'Tick visit': 'Weka ziara',
    'no phone': 'hakuna namba',
    'Call': 'Piga simu',
    'name, account, phone, branch': 'jina, akaunti, namba, tawi',
    'Undo this tick': 'Ondoa alama hii',
    'Visit removed': 'Ziara imeondolewa',
    'Tick a visit here as you make it - it counts the same as the agent list, and you can undo your own tick for 6 hours':
      'Weka ziara hapa unapoifanya - inahesabika sawa na kwenye orodha ya mawakala, na unaweza kuiondoa yako ndani ya saa 6',
    'Not served': 'Hajahudumiwa',
    'Visit recorded': 'Ziara imeandikwa',
    'not in your branches': 'si wa matawi yako',
    'not yet': 'bado',
    'the office file': 'faili la ofisi',
    'Visited': 'Ametembelewa',
    'Search': 'Tafuta',
    'of these are outside your branches, so they do not count towards your target':
      'kati ya hizi ziko nje ya matawi yako, hivyo hazihesabiki kwenye lengo lako',
    'You': 'Wewe',
    'By': 'Na nani',
    'No visits recorded for this month yet.': 'Hakuna ziara iliyorekodiwa mwezi huu bado.',
    'Every agent in your branches has been visited.': 'Kila wakala wa matawi yako ametembelewa.',
    'No agents in your branches yet. Ask your OM to assign you a branch.':
      'Hakuna mawakala katika matawi yako bado. Muombe OM akupe tawi.',
    'Taken off by an office file': 'Zilizoondolewa na faili la ofisi',
    'These visits were removed when a performance file did not name them. From now on a visit you tick yourself is never removed - this is the record of what was.':
      'Ziara hizi ziliondolewa wakati faili la utendaji halikuzitaja. Kuanzia sasa ziara unayoiweka mwenyewe haiondolewi - hii ni kumbukumbu ya yaliyopita.',
    'Ticked': 'Iliwekwa',
    'Taken off': 'Iliondolewa',
    'nothing that day': 'hakuna siku hiyo',
    'new': 'wapya',
    'quiet this month': 'kimya mwezi huu',
    'NOBODY': 'HAKUNA',
    'None': 'Hakuna',
    'Tick at least one till for the picture': 'Chagua angalau till moja kwa ajili ya picha',
    'Still loading the bank\'s tills - try again in a moment': 'Bado napakia till za benki - jaribu tena baada ya muda mfupi',
    'No day of the bank\'s file in this month yet': 'Hakuna siku ya faili la benki katika mwezi huu bado',
    'What each till put in on the bank\'s newest day: who holds it, where it sits, what it moved that day and its share of the day - and the ones that did nothing, in red.':
      'Kila till ilichangia nini katika siku mpya zaidi ya benki: nani anaishikilia, ipo wapi, ilihamisha kiasi gani siku hiyo na sehemu yake ya siku - na zile ambazo hazikufanya kitu, kwa rangi nyekundu.',
    'THE OFFICE RESULT - FROM THE PERFORMANCE FILES': 'MATOKEO YA OFISI - KUTOKA MAFAILI YA UTENDAJI',
    'of them from the bank\'s own file': 'wametoka katika faili la benki yenyewe',
    'agents the bank served are not in the agent list': 'mawakala waliohudumiwa na benki hawapo katika orodha ya mawakala',
    'main KPIs from the uploaded performance file': 'vipimo vikuu kutoka faili la utendaji lililopakiwa',
    'main KPIs from the bank\'s daily file': 'vipimo vikuu kutoka faili la kila siku la benki',
    'and the bank\'s daily file': 'na faili la kila siku la benki',
    'no performance file uploaded yet': 'hakuna faili la utendaji lililopakiwa bado',
    'to': 'hadi',
    'THE SAME MONTH - FILE PLUS FIELD': 'MWEZI HUOHUO - FAILI PAMOJA NA KAZI YA UWANDANI',
    'The office result exactly as the uploaded files report it: the performance file, and every agent the bank\'s own daily file shows transacting. This is the number the commission is settled on.':
      'Matokeo ya ofisi kama mafaili yaliyopakiwa yanavyoyaeleza: faili la utendaji, na kila wakala ambaye faili la kila siku la benki linaonyesha amefanya miamala. Hii ni namba ambayo kamisheni inalipwa kwayo.',
    'Same month and station as the section above.': 'Mwezi na kituo sawa na sehemu iliyo juu.',
    'BDOs': 'Maafisa (BDO)',
    'BDO': 'BDO',
    'Base': 'Msingi',
    'Covered': 'Imefikiwa',
    'High earners served': 'Wanaolipa zaidi waliohudumiwa',
    'Still untouched': 'Bado hawajafikiwa',
    'High earners NOT served': 'Wanaolipa zaidi AMBAO hawajahudumiwa',
    'The money still sitting in his round. Biggest list first.':
      'Fedha bado zipo kwenye mzunguko wake. Orodha kubwa kwanza.',
    'Ordered by high earners still untouched - the BDO at the top is the one to speak to today.':
      'Imepangwa kwa wanaolipa zaidi ambao hawajafikiwa - BDO wa juu ndiye wa kuzungumza naye leo.',
    'Every BDO\'s round, how far through it he is, and the high earners he has not reached yet. Tap a name to open him.':
      'Mzunguko wa kila BDO, amefikia wapi, na wanaolipa zaidi ambao hajawafikia. Gusa jina kumfungua.',
    'All BDOs': 'BDO wote',
    'His round': 'Mzunguko wake',
    'His whole round': 'Mzunguko wake wote',
    'not served': 'hajahudumiwa',
    'all served': 'wote wamehudumiwa',
    'to go': 'zimebaki',
    'left': 'zimebaki',
    'More': 'Zaidi',
    'Database Upload': 'Upakiaji wa Database',
    'Every office file comes in here. Pick what kind it is - only the performance file scores anybody or raises a flag.':
      'Kila faili la ofisi linaingia hapa. Chagua ni aina gani - faili la utendaji pekee ndilo linalotoa alama au kuweka bendera.',
    'What are you uploading?': 'Unapakia nini?',
    'scores': 'inatoa alama',
    'This file scores and flags': 'Faili hili linatoa alama na bendera',
    'Updates the database only - never scores, never flags':
      'Linasasisha database tu - halitoi alama wala bendera',
    'Columns': 'Safu',
    'Clear result': 'Futa matokeo',
    'Importing': 'Inapakia',
    'rows...': 'safu...',
    'No scores and no flags from this file': 'Hakuna alama wala bendera kutoka faili hili',
    'new agents added': 'mawakala wapya wameongezwa',
    '- BDOs can claim them under NEW in My Agent Base.':
      '- BDO wanaweza kuwachukua chini ya MPYA kwenye Base Yangu.',
    'weekly performance': 'utendaji wa wiki',
    'monthly database baseline': 'msingi wa database wa mwezi',
    'physical locations': 'maeneo halisi',
    'priority base': 'base ya kipaumbele',
    'commission rows saved': 'safu za kamisheni zimehifadhiwa',
    'Open Commission & Months to calculate the release.': 'Fungua Kamisheni na Miezi kukokotoa malipo.',
    'Commission file saved': 'Faili la kamisheni limehifadhiwa',
    'Upload complete': 'Upakiaji umekamilika',
    'Now showing': 'Sasa inaonyesha',
    'Now showing all stations': 'Sasa inaonyesha vituo vyote',
    'New agents to claim': 'Mawakala wapya wa kuchukua',
    'My round': 'Mzunguko wangu',
    'NEW - not yet mine': 'MPYA - bado si wangu',
    'Agents whose physical location nobody has captured are here too - go, find the place, serve him, and he becomes yours.':
      'Mawakala ambao hakuna aliyerekodi mahali walipo wapo hapa pia - nenda, tafuta mahali, mhudumie, naye atakuwa wako.',
    'Agents in the company database that no BDO owns this month. Serve one and he joins your round.':
      'Mawakala waliopo kwenye database ambao hakuna BDO aliyewachukua mwezi huu. Mhudumie mmoja naye anaingia kwenye mzunguko wako.',
    'All sections': 'Sehemu zote',
    'Main navigation': 'Urambazaji mkuu',
    'Home': 'Nyumbani',
    'My Base': 'Base Yangu',
    'Report': 'Ripoti',
    'Field': 'Uwandani',
    'Real Perf.': 'Utendaji',
    'Upload': 'Pakia',
    'Targets': 'Malengo',
    'Reports': 'Ripoti',
    'Settings': 'Mipangilio',
    'TEAM TODAY': 'TIMU LEO',
    'NO KPI RECORDED IN OVER 24 HOURS': 'HAKUNA KPI ILIYOWEKWA KWA ZAIDI YA MASAA 24',
    'You have not recorded a single KPI yet.': 'Bado hujaweka hata KPI moja.',
    'Your last KPI was': 'KPI yako ya mwisho ilikuwa',
    'that is': 'hiyo ni',
    'hours ago': 'masaa yaliyopita',
    'working days with nothing': 'siku za kazi bila kitu',
    'Your OM sees this too. Serve an agent, tick a visit or wake a dormant one today.':
      'OM wako anaona hii pia. Mhudumie wakala, weka alama ya ziara au mwamshe aliyelala leo.',
    'Open My Agent Base': 'Fungua Base Yangu ya Mawakala',
    'Base coverage - how much of his own round each BDO has served':
      'Ufikiaji wa base - kila BDO amehudumia kiasi gani cha mzunguko wake',
    'His round is the agents carried from last month plus anyone added to him this month. Served counts the ones he has actually done.':
      'Mzunguko wake ni mawakala waliobebwa kutoka mwezi uliopita pamoja na walioongezwa mwezi huu. Waliohudumiwa ni wale aliowafanyia kweli.',
    'Still to serve': 'Waliobaki kuhudumiwa',
    'No BDO has a round for this month yet.': 'Hakuna BDO mwenye mzunguko wa mwezi huu bado.',
    'Loading the photo...': 'Inapakia picha...',
    'Open the photo in a new tab': 'Fungua picha kwenye kichupo kipya',
    'The photo could not be loaded': 'Picha haikuweza kupakiwa',
    'The mark is still valid - only the picture is missing. Ask the BDO to re-attach it, or open the link below.':
      'Alama bado ni halali - picha tu ndiyo haipo. Muombe BDO aiambatanishe tena, au fungua kiungo hapa chini.',
    'Where each BDO\'s work is filed': 'Kazi ya kila BDO imehifadhiwa wapi',
    'in the wrong month': 'ziko kwenye mwezi usio sahihi',
    'all correctly filed': 'zote zimehifadhiwa sawa',
    'Serving credits per BDO per month. The bold column is the open month. A BDO who worked before the month rolled over can have his taps sitting in the previous column - the repair moves them by their own timestamp.':
      'Sifa za kuhudumia kwa kila BDO kwa mwezi. Safu iliyokolezwa ni mwezi ulio wazi. BDO aliyefanya kazi kabla mwezi haujabadilika anaweza kuwa na alama zake kwenye safu iliyopita - urekebishaji unazihamisha kwa muda wake wenyewe.',
    'Filed under': 'Imehifadhiwa chini ya',
    'Actually done in': 'Ilifanyika kweli',
    'Rows': 'Safu',
    'Re-file work by its own timestamp': 'Hamisha kazi kwa muda wake wenyewe',
    'Last run': 'Mara ya mwisho',
    'Re-filing done': 'Uhamishaji umekamilika',
    'No BDO serving credits in the last few months.': 'Hakuna sifa za kuhudumia za BDO miezi ya karibuni.',
    'KPIs done by the team': 'KPI zilizofanywa na timu',
    'you': 'wewe',
    'BDOs out today': 'BDO waliopo kazini leo',
    'You are leading today': 'Unaongoza leo',
    'of': 'kati ya',
    'Apply these to ALL BDOs': 'Weka hizi kwa BDO WOTE',
    'Only fill BDOs with no targets yet': 'Jaza tu BDO wasio na malengo bado',
    'Set everyone in one entry, then adjust the exceptions above.':
      'Weka wote kwa mara moja, kisha rekebisha wachache tofauti hapo juu.',
    'Overwrite the targets of EVERY BDO for': 'Badilisha malengo ya KILA BDO kwa',
    'Individual changes made so far will be replaced.': 'Mabadiliko ya mtu mmoja mmoja yaliyofanyika yatafutwa.',
    'Give these targets to every BDO who has none set for': 'Toa malengo haya kwa kila BDO asiye na malengo kwa',
    'BDOs set': 'BDO wamewekewa',
    'left untouched': 'hawakuguswa',
    'Waiting for the final performance file': 'Tunasubiri faili la mwisho la utendaji',
    'These months ended and the new one opened automatically. Upload their final file to settle the achievement and commission.':
      'Miezi hii imeisha na mwezi mpya umefunguliwa wenyewe. Pakia faili lao la mwisho ili kukamilisha ufikiaji na kamisheni.',
    'Go to Weekly Upload': 'Nenda Kupakia Wiki',
    'Active - confirmed by this month\'s file': 'Hai - imethibitishwa na faili la mwezi huu',
    'Active - carried from last month; no file has covered him yet this month':
      'Hai - imebebwa kutoka mwezi uliopita; hakuna faili lililomgusa mwezi huu bado',
    'carried': 'imebebwa',
    'Real Performance': 'Utendaji Halisi',
    'The uploaded file PLUS the work your BDOs did in the field, added together and counted once.':
      'Faili lililopakiwa PAMOJA na kazi BDO walizofanya uwandani, zimejumlishwa na kuhesabiwa mara moja.',
    'No double counting: an agent can hold only ONE credit per KPI per month, so a KPI already in the file is never added again when a BDO also ticked it. "From field" is only the work the file does not contain.':
      'Hakuna kuhesabu mara mbili: wakala anaweza kuwa na sifa MOJA tu kwa kila KPI kwa mwezi, hivyo KPI iliyopo kwenye faili haiongezwi tena hata kama BDO naye aliweka alama. "Kutoka uwandani" ni kazi ambayo faili halina.',
    'Combined against target': 'Jumla dhidi ya lengo',
    'Weighted achievement': 'Ufikiaji wenye uzito',
    'Achievement (plain average)': 'Ufikiaji (wastani wa kawaida)',
    'weights total': 'jumla ya uzito',
    'no weights set - set them in Monthly Targets': 'hakuna uzito uliowekwa - weka kwenye Malengo ya Mwezi',
    'Office score': 'Alama ya ofisi',
    'from the uploaded file - the dashboard number': 'kutoka faili lililopakiwa - namba ya dashibodi',
    'no file uploaded yet - the dashboard falls back to live marks':
      'hakuna faili lililopakiwa bado - dashibodi inatumia alama za moja kwa moja',
    'Difference': 'Tofauti',
    'what counting the field work changes': 'kinachobadilika ukihesabu kazi ya uwandani',
    'Every KPI that carries a weight, and how each one feeds the score above.':
      'Kila KPI yenye uzito, na jinsi kila moja inavyochangia alama iliyo juu.',
    'Weight': 'Uzito',
    'weighted': 'yenye uzito',
    'WEIGHTED AVERAGE': 'WASTANI WENYE UZITO',
    'Activeness is a NET: agents waked minus agents that fell asleep this month. A negative month scores negative and pulls the weighted average down.':
      'Uhai ni JUMLA HALISI: mawakala walioamshwa toa waliolala mwezi huu. Mwezi hasi hupata alama hasi na hushusha wastani wenye uzito.',
    'waked': 'walioamshwa',
    'slept': 'waliolala',
    'From file': 'Kutoka faili',
    'From field': 'Kutoka uwandani',
    'Combined': 'Jumla',
    'Target': 'Lengo',
    'Attainment': 'Ufikiaji',
    'file alone': 'faili peke yake',
    'no target': 'hakuna lengo',
    'Per BDO - what each one really produced': 'Kwa kila BDO - kila mmoja alizalisha nini hasa',
    'Nothing credited this month yet.': 'Hakuna kilichowekwa mwezi huu bado.',
    'Recruitment - the real monthly picture': 'Uandikishaji - picha halisi ya mwezi',
    'The app only sees the forms your BDOs opened in it. Type the files that reached the bank outside the app so the month reads true.':
      'Mfumo unaona tu fomu ambazo BDO walifungua ndani yake. Andika faili zilizofika benki nje ya mfumo ili mwezi usomeke kwa ukweli.',
    'Submitted to bank': 'Zilizopelekwa benki',
    'Forms in app': 'Fomu ndani ya mfumo',
    'Became agents': 'Walioanza kuwa mawakala',
    'No recruitment recorded this month yet.': 'Hakuna uandikishaji uliorekodiwa mwezi huu bado.',
    'e.g. 6 files handed over at the branch on the 12th': 'mf. faili 6 zilikabidhiwa tawini tarehe 12',
    'Note': 'Maelezo',
    'TOTAL': 'JUMLA',
    'Saved': 'Imehifadhiwa',
    'Downloaded': 'Imepakuliwa',
    'Download Excel': 'Pakua Excel',
    'From the performance file': 'Kutoka faili la utendaji',
    'uploaded': 'lilipakiwa',
    'no BDO was named on that row': 'hakuna BDO aliyetajwa kwenye safu hiyo',
    'Ticked in the field by': 'Iliwekwa alama uwandani na',
    'at': 'saa',
    'file': 'faili',
    'Nobody was named in the file - take this over if you did it':
      'Hakuna aliyetajwa kwenye faili - chukua hii kama ni wewe uliyefanya',
    'The performance file did not back this - awaiting the BDO answer':
      'Faili la utendaji halikuunga mkono hili - tunasubiri jibu la BDO',
    'Flagged - the BDO says he did it': 'Ina alama - BDO anasema alifanya',
    'Flagged - the BDO agreed with the file': 'Ina alama - BDO amekubaliana na faili',
    'What everyone is doing today, and where you stand.': 'Kila mtu anafanya nini leo, na wewe uko wapi.',
    'Your month so far, and where you stand against the rest.':
      'Mwezi wako hadi sasa, na uko wapi ukilinganisha na wenzako.',
    'Every claim you made matches the performance file. Keep it up!':
      'Kila dai lako linalingana na faili la utendaji. Endelea hivyo!',
    'Settings & Data': 'Mipangilio na Data',
    'The rules everyone works by, and every eraser in one place. Performance and all reports recalculate instantly after any erase. Everything here is audit-logged.':
      'Kanuni tunazofuata wote, na vifutio vyote mahali pamoja. Utendaji na ripoti zote hukokotolewa upya mara moja baada ya kufuta. Kila kitu hapa kinawekwa kwenye kumbukumbu.',
    'Dashboard & field rules': 'Kanuni za dashibodi na kazi za nje',
    'Ticked KPIs appear on everyone\'s dashboard. APK counts only when an agent reads the required version or newer.':
      'KPI zilizotiwa alama zinaonekana kwenye dashibodi ya kila mtu. APK inahesabika tu wakala akiwa na toleo linalotakiwa au jipya zaidi.',
    'Required APK version': 'Toleo la APK linalotakiwa',
    'Rules saved': 'Kanuni zimehifadhiwa',
    'Save': 'Hifadhi',
    'All stations': 'Vituo vyote',
    'All stations combined': 'Vituo vyote kwa pamoja',
    'Everything below reads': 'Kila kitu hapa chini kinasoma',
    'only': 'pekee',
    'using office-wide targets': 'inatumia malengo ya ofisi nzima',
    'Set targets for': 'Weka malengo ya',
    'no targets set': 'hakuna malengo yaliyowekwa',
    'Editing': 'Unahariri',
    'Editing the all-stations roll-up': 'Unahariri jumla ya vituo vyote',
    'nothing saved here yet': 'hakuna kilichohifadhiwa hapa bado',
    'Targets saved for': 'Malengo yamehifadhiwa kwa',
    'rows had no SA STATION': 'safu hazikuwa na SA STATION',
    'counted as': 'zimehesabiwa kama',
    'so nothing drops out of that station\'s attainment - fix the column in the file when you can.':
      'ili kisiwepo kinachopotea kwenye ufikiaji wa kituo hicho - rekebisha safu kwenye faili utakapoweza.',
    'The performance file did not back these claims. Say whether each one is true - your answer goes to the OM.':
      'Faili la utendaji halikuunga mkono madai haya. Sema kama kila moja ni kweli - jibu lako linaenda kwa OM.',
    'Your answer': 'Jibu lako',
    'I confirm': 'Nakubali',
    'I dispute': 'Napinga',
    'True': 'Ni kweli',
    'Not true': 'Si kweli',
    'Why is this flag wrong?': 'Kwa nini alama hii si sahihi?',
    'Explain what really happened - the OM reads this before deciding.':
      'Eleza kilichotokea hasa - OM atasoma kabla ya kuamua.',
    'Your explanation': 'Maelezo yako',
    'e.g. I served him on the 22nd, receipt attached': 'mf. Nilimhudumia tarehe 22, risiti imeambatanishwa',
    'Send answer': 'Tuma jibu',
    'Answer sent to the OM': 'Jibu limetumwa kwa OM',
    'Write why you disagree - the OM reads this': 'Andika kwa nini hukubaliani - OM atasoma hii',
    'BDO confirms': 'BDO amekubali',
    'BDO disputes': 'BDO amepinga',
    'no answer yet': 'bado hajajibu',
    'BDO answer': 'Jibu la BDO',
    'Flags need your decision': 'Alama zinahitaji uamuzi wako',
    'answered by BDOs': 'zimejibiwa na BDO',
    'Open Flags': 'Fungua Alama',
    'No flags this month': 'Hakuna alama mwezi huu',
    'Every BDO claim matches the performance file.': 'Kila dai la BDO linalingana na faili la utendaji.',
    'Waking proof': 'Uthibitisho wa kuamsha',
    'Photo only': 'Picha tu',
    'Photo or typed note': 'Picha au maandishi',
    'Attach the receipt photo - a typed note is not accepted for waking':
      'Ambatanisha picha ya risiti - maandishi hayakubaliki kwa kuamsha',
    'KPI still to do': 'KPI iliyobaki',
    'Search in': 'Tafuta katika',
    'Served': 'Amehudumiwa',
    'Not served yet': 'Hajahudumiwa bado',
    'Already served': 'Tayari amehudumiwa',
    'Missing': 'Haipo',
    'Captured': 'Imechukuliwa',
    'Sort by': 'Panga kwa',
    'Most still to do': 'Waliobaki zaidi',
    'Acceleration': 'Kuongeza miamala',
    'Still short': 'Bado hawajafikia',
    'Still short - least left first': 'Bado hawajafikia - waliobaki kidogo kwanza',
    'Acceleration - least left first': 'Kuongeza miamala - waliobaki kidogo kwanza',
    'Target achieved': 'Lengo limefikiwa',
    'Has a target': 'Wana lengo',
    'Accel achieved': 'Lengo limefikiwa',
    'Withdraw Target': 'Lengo la kutoa',
    'Withdraw transactions': 'Miamala ya kutoa',
    'target from the database file; no performance file yet': 'lengo kutoka faili la database; bado hakuna faili la utendaji',
    'name, acc, phone, branch, location...': 'jina, acc, simu, tawi, mahali...',
    'carried from last month': 'wamebebwa kutoka mwezi uliopita',
    'No agent matches these filters - clear them to see your whole round.':
      'Hakuna wakala anayelingana na vichujio hivi - viondoe uone mzunguko wako wote.',
    'Your round for this month - agents carried from last month plus anyone you serve now.':
      'Mzunguko wako wa mwezi huu - mawakala waliobebwa kutoka mwezi uliopita pamoja na unaowahudumia sasa.',
    'Visit not done': 'Visit haijafanyika',
    'APK not done': 'APK haijafanyika',
    'Not active': 'Si active',
    'Inactive': 'Si active',
    'No status': 'Hakuna hali',
    'no status': 'hakuna hali',
    'Visit done': 'Visit imefanyika',
    'APK done': 'APK imefanyika',
    'Preparing the photo...': 'Inaandaa picha...',
    'This photo format is not supported. Take the picture with the camera instead.':
      'Muundo huu wa picha haukubaliki. Piga picha kwa kamera badala yake.',
    'Photo too large - take a smaller picture.': 'Picha ni kubwa mno - piga picha ndogo zaidi.',
    'Could not read the photo - try again.': 'Imeshindwa kusoma picha - jaribu tena.',
    'All': 'Zote',
    'No report days yet.': 'Bado hakuna siku za ripoti.',
    'working day without a report': 'siku ya kazi bila ripoti',
    'No report on a working day': 'Hakuna ripoti siku ya kazi',
    'High-earner priority list': 'Orodha ya kipaumbele ya wanaoingiza zaidi',
    'High earners - PRIORITY to serve': 'Wanaoingiza zaidi - KIPAUMBELE kuhudumia',
    'The OM\'s commission list, matched live: only the NOT-served appear. Pick your SA station first.':
      'Orodha ya kamisheni ya OM, inalinganishwa papo hapo: wasiohudumiwa tu ndio wanaonekana. Chagua SA station yako kwanza.',
    'pick...': 'chagua...',
    'Show list': 'Onyesha orodha',
    'Pick your SA station first': 'Chagua SA station yako kwanza',
    'already served': 'wamehudumiwa tayari',
    'showing the NOT-served only': 'inaonyesha wasiohudumiwa tu',
    'LIST': 'ORODHA',
    'above 2,000,000': 'zaidi ya 2,000,000',
    'above 1,000,000': 'zaidi ya 1,000,000',
    'above 500,000': 'zaidi ya 500,000',
    'above 100,000': 'zaidi ya 100,000',
    'above 50,000': 'zaidi ya 50,000',
    'not in system yet': 'bado hayupo kwenye mfumo',
    'Every high earner here is already served. Excellent.': 'Kila mwenye kuingiza zaidi hapa amehudumiwa. Vizuri sana.',
    'The OM has not uploaded a high-earner list yet.': 'OM bado hajapakia orodha ya wanaoingiza zaidi.',
    'Upload high earners': 'Pakia wanaoingiza zaidi',
    'high earners saved': 'wanaoingiza zaidi wamehifadhiwa',
    /* the standing list, printed above the upload button (v2.12) */
    'The list the system is using now': 'Orodha mfumo unayotumia sasa',
    'No high-earner list in the system': 'Hakuna orodha ya wanaoingiza zaidi kwenye mfumo',
    'Every agent reads LIST F and no BDO has a priority order until a file is uploaded here.':
      'Kila wakala anasomeka LIST F na hakuna BDO mwenye mpangilio wa kipaumbele hadi faili lipakiwe hapa.',
    'agents': 'mawakala',
    'banded on': 'imepangwa kwa',
    'column not recorded - uploaded before v2.12': 'safu haijarekodiwa - ilipakiwa kabla ya v2.12',
    'biggest': 'kubwa zaidi',
    'under 50K, left off': 'chini ya 50K, wameachwa',
    'Check this': 'Angalia hili',
    'Not one agent reached LIST A, B or C. That is what reading the dealer\'s share instead of the agent\'s TOTAL COMMISSION looks like - upload the file again and the bands will spread.':
      'Hakuna wakala hata mmoja aliyefika LIST A, B au C. Hivyo ndivyo inavyoonekana ukisoma sehemu ya wakala mkuu badala ya TOTAL COMMISSION ya wakala mwenyewe - pakia faili tena na madaraja yatatawanyika.',
    'Older than this month': 'Ni ya zamani kuliko mwezi huu',
    'This list came in last month or earlier. The field is being sent after that month\'s money.':
      'Orodha hii iliingia mwezi uliopita au mapema zaidi. Wafanyakazi wanapelekwa kufuata fedha za mwezi ule.',
    'Serve': 'Hudumia',
    'Serving receipt': 'Risiti ya kuhudumia',
    'Serving receipt photo': 'Picha ya risiti ya kuhudumia',
    'Optional': 'Hiari',
    'Compulsory': 'Lazima',
    'COMPULSORY': 'LAZIMA',
    'optional': 'hiari',
    'Attach the serving receipt photo - the OM has made it compulsory': 'Ambatanisha picha ya risiti ya kuhudumia - OM ameifanya lazima',
    'Confirm the agent\'s physical location - it becomes his known location and counts him into your base.':
      'Thibitisha mahali alipo wakala - inakuwa mahali pake pa kujulikana na inamuingiza kwenye base yako.',
    'Save & mark served': 'Hifadhi & weka amehudumiwa',
    'Physical location': 'Mahali alipo',
    'Type the physical location': 'Andika mahali alipo',
    'My day so far': 'Siku yangu hadi sasa',
    'done': 'zimekamilika',
    'Served today': 'Waliohudumiwa leo',
    'Visits today': 'Visits leo',
    'today': 'leo',
    'Activeness today': 'Activeness leo',
    'Nothing yet today - your first tick will show here the moment you make it. Twende kazi! 💪':
      'Bado hakuna kitu leo - alama yako ya kwanza itaonekana hapa mara tu utakapoiweka. Twende kazi! 💪',
    'From (EAT)': 'Kuanzia (EAT)',
    'To (EAT)': 'Hadi (EAT)',
    'All day': 'Siku nzima',
    'Morning': 'Asubuhi',
    'Afternoon': 'Mchana',
    'Evening': 'Jioni',
    'Download window': 'Pakua kipindi',
    'Every KPI your BDOs ticked inside the chosen time window (EAT).': 'Kila KPI ambayo BDO wako waliweka ndani ya kipindi ulichochagua (EAT).',
    'Showing': 'Inaonyesha',
    'Flags': 'Alama',
    'Every BDO live mark cross-checked against the uploaded performance file. Matched = both agree, Mismatch = the file said NOT.':
      'Kila alama ya BDO inalinganishwa na faili la utendaji lililopakiwa. Zimelingana = zote zinakubaliana, Hazikulingana = faili linasema SIVYO.',
    'Per BDO x KPI': 'Kwa BDO x KPI',
    'matched vs mismatch': 'zimelingana dhidi ya hazikulingana',
    /* one doorway for the agent database, and one entry per file (v2.7) */
    'Agent List': 'Orodha ya Mawakala',
    'Follow-up': 'Kufuatilia',
    'Unserved': 'Hawakuhudumiwa',
    'Txn Acceleration': 'Kuongeza Miamala',
    'Locations': 'Mahali Walipo',
    'Acceleration ticks': 'Alama za kuongeza miamala',
    'Which days': 'Siku zipi',
    'This month, per officer': 'Mwezi huu, kwa kila ofisa',
    'Who ticked an agent into his withdraw target, and whether the file has confirmed it.':
      'Nani aliweka alama kwa wakala kwenye lengo lake la withdraw, na kama faili limethibitisha.',
    'Every officer': 'Kila ofisa',
    'Arrangement': 'Mpangilio',
    'One sheet: officers down, months across': 'Jedwali moja: maofisa chini, miezi kulia',
    'A sheet per month': 'Jedwali moja kwa kila mwezi',
    'The month above, with every KPI': 'Mwezi ulioko juu, pamoja na kila KPI',
    'BDO monthly weights': 'Alama za mwezi za BDO',
    'The score every officer achieved month by month, and the average he is actually running at.':
      'Alama ambayo kila ofisa alipata mwezi kwa mwezi, na wastani anaoendesha kwa kweli.',
    'High earners, officer by officer': 'Wakala wakubwa, ofisa kwa ofisa',
    'High earners, officer by officer (Word)': 'Wakala wakubwa, ofisa kwa ofisa (Word)',
    'His biggest agents, served and not. Leave the box on every officer for the whole team.':
      'Wakala wake wakubwa, waliohudumiwa na wasiohudumiwa. Acha kisanduku kwenye kila ofisa ili upate timu yote.',
    /* the office's own copy (v2.7) */
    'The office\'s own copy': 'Nakala ya ofisi yenyewe',
    'Every receipt photo': 'Picha zote za risiti',
    'The whole database': 'Database nzima',
    'photos': 'picha',
    'tables': 'majedwali',
    'rows': 'safu',
    'last taken': 'ilichukuliwa',
    'never taken': 'haijachukuliwa hata mara moja',
    'Every month': 'Kila mwezi',
    'Two things in this app exist nowhere else: the receipt photos your officers took, and the database. The program itself can be put back from the repository any day; these cannot. Take a copy and keep it somewhere that is not this hosting account - a laptop, a phone, a Drive folder.':
      'Vitu viwili katika mfumo huu havipo mahali pengine popote: picha za risiti ambazo maofisa wako walipiga, na database. Programu yenyewe inaweza kurudishwa kutoka kwenye hifadhi ya msimbo siku yoyote; hivi viwili haviwezi. Chukua nakala na uiweke mahali ambapo si akaunti hii ya hosting - laptop, simu, au folda ya Drive.',
    'The photo archive opens on any computer: one folder per month, then one per officer, each picture named for its agent, with a list of them all. The database copy is plain SQL - "mysql -u user -p database < the file" puts it back into an empty database.':
      'Faili la picha linafunguka kwenye kompyuta yoyote: folda moja kwa mwezi, kisha moja kwa kila ofisa, kila picha ina jina la wakala wake, pamoja na orodha ya zote. Nakala ya database ni SQL ya kawaida - "mysql -u user -p database < faili" inairudisha kwenye database tupu.',
    'The photo archive opens on any computer: one folder per month, then one per officer, each picture named for its agent, with a list of them all. The database copy carries every password in the company, so it is the MD\'s own to take.':
      'Faili la picha linafunguka kwenye kompyuta yoyote: folda moja kwa mwezi, kisha moja kwa kila ofisa, kila picha ina jina la wakala wake, pamoja na orodha ya zote. Nakala ya database inakuwa na kila neno la siri la kampuni, kwa hiyo ni ya MD mwenyewe kuichukua.',
    'A copy taken once a month, kept off this hosting account, is the whole habit. Nothing else in this app protects you from losing the account itself.':
      'Nakala moja kwa mwezi, iliyowekwa nje ya akaunti hii ya hosting, ndiyo tabia yote inayotakiwa. Hakuna kitu kingine katika mfumo huu kinakulinda kama akaunti yenyewe itapotea.',
    'The archive is being built - the download starts when it is ready. Big folders take a minute.':
      'Faili linaandaliwa - upakuaji utaanza likiwa tayari. Folda kubwa zinachukua dakika moja.',
    'The copy is being written - the download starts when it is ready.':
      'Nakala inaandikwa - upakuaji utaanza ikiwa tayari.',
    'This copy carries every password and authenticator secret in the company. Keep it somewhere private, and never on a shared computer. Take it?':
      'Nakala hii inakuwa na kila neno la siri na siri ya authenticator ya kampuni. Iweke mahali pa siri, na si kwenye kompyuta inayotumiwa na watu wengi. Uichukue?',
    'Green = matched, red = mismatch. Bigger red = more suspicious claims.': 'Kijani = zimelingana, nyekundu = hazikulingana. Nyekundu kubwa = madai mengi ya shaka.',
    'Every claim': 'Kila madai',
    'BDO, agent name, acc, branch, station': 'BDO, jina la wakala, acc, tawi, kituo',
    'Matched': 'Zimelingana',
    'Flagged': 'Zenye alama',
    'MISMATCH': 'HAZIKULINGANA',
    'MATCHED': 'ZIMELINGANA',
    'mismatch': 'hazikulingana',
    'matched': 'zimelingana',
    'shown': 'zinaonyeshwa',
    'No live BDO marks in this month yet.': 'Hakuna alama za moja kwa moja za BDO mwezi huu bado.',
    'Flag details moved to their own tab.': 'Maelezo ya alama yamehamishiwa kwenye tabu yao.',
    'Detail': 'Maelezo',
    'Branch': 'Tawi',
    'Station': 'Kituo',
    'When': 'Wakati',
    'Agent': 'Wakala',
    'Status updated': 'Hali imesasishwa',
    'Field Tasks': 'Kazi za Uwandani',
    'Agents you can CLAIM. They join your base only once you act on them - they do not touch your performance until then.':
      'Mawakala unaoweza KUCHUKUA. Wanaingia kwenye base yako pale tu utakapowashughulikia - hawaathiri utendaji wako kabla ya hapo.',
    'Special agents - served by PARTNERS': 'Mawakala maalum - waliohudumiwa na PARTNERS',
    'The partner served these agents. Visit them, capture the physical location and take them into your base.':
      'Partner aliwahudumia mawakala hawa. Watembelee, chukua mahali walipo na uwaingize kwenye base yako.',
    'No partner-served agents right now.': 'Hakuna mawakala waliohudumiwa na partners kwa sasa.',
    'Set location': 'Weka mahali',
    'located': 'ana mahali',
    'partner-served agents are waiting to be claimed.': 'mawakala waliohudumiwa na partners wanasubiri kuchukuliwa.',
    'Open Field Tasks': 'Fungua Kazi za Uwandani',
    'Activeness - wake or recruit': 'Activeness - amsha au sajili',
    'Both count in the SAME Activeness KPI this month: agents you WAKE and brand-new agents you RECRUIT.':
      'Vyote vinahesabika kwenye KPI moja ya Activeness mwezi huu: mawakala unaoWAAMSHA na mawakala WAPYA unaoWASAJILI.',
    'Wake inactive agents': 'Amsha mawakala walio inactive',
    'Live work today': 'Kazi za leo moja kwa moja',
    'Every KPI your BDOs tick today, with the exact time (EAT).': 'Kila KPI ambayo BDO wako wanaweka leo, na saa kamili (EAT).',
    'Day': 'Siku',
    'Refresh': 'Onyesha upya',
    'Download day': 'Pakua siku',
    'No live work yet today.': 'Hakuna kazi bado leo.',
    'Nothing ticked yet today.': 'Hakuna iliyowekwa alama bado leo.',
    'Every tick, newest first': 'Kila alama, mpya kwanza',
    'New agent forms today': 'Fomu za wakala mpya leo',
    'Confirmed won\'t return today': 'Waliothibitisha hawatarudi leo',
    'Nothing to download for this day': 'Hakuna cha kupakua kwa siku hii',
    'ticks exported': 'alama zimepakuliwa',
    'proof': 'uthibitisho',
    'Activeness': 'Activeness',
    'Visits': 'Visits',
    'App files do not match': 'Faili za mfumo hazilingani',
    'Browser files are version': 'Faili za kivinjari ni toleo',
    'the server is': 'seva ni',
    'Only some files were uploaded. Re-deploy every file, then press Ctrl+F5.':
      'Baadhi tu ya faili zilipakiwa. Pakia faili zote tena, kisha bonyeza Ctrl+F5.',
    'Marking is switched off': 'Kuweka alama kumezimwa',
    'Your role cannot mark KPIs - ask the admin to switch ON "My Agent Base -> Edit" for your role.':
      'Cheo chako hakiwezi kuweka KPI - muombe admin awashe "My Agent Base -> Edit" kwa cheo chako.',
    'The month is': 'Mwezi ni',
    'KPIs can only be marked while the month is OPEN.': 'KPI zinawekwa tu wakati mwezi uko OPEN.',
    'Theme': 'Muonekano',
    'Choose theme': 'Chagua muonekano',
    'Pick the colours you like. Saved on this device.': 'Chagua rangi unazopenda. Zinahifadhiwa kwenye kifaa hiki.',
    'Fire orange': 'Fire orange',
    'Fire green & white': 'Fire green na nyeupe',
    'Fire yellow & white': 'Fire yellow na nyeupe',
    'Fire blue & white': 'Fire blue na nyeupe',
    'the original': 'ya awali',
    'light': 'nyeupe',
    'Fire orange mode': 'Hali ya fire orange',
    'Done': 'Nimemaliza',
    'Were-ACTIVE-last-month first: they went silent - wake them before month end. Waking asks for receipt proof and the physical location.':
      'Waliokuwa ACTIVE mwezi uliopita kwanza: wamekaa kimya - waamshe kabla mwezi haujaisha. Kuamsha kunahitaji uthibitisho wa risiti na mahali alipo.',
    'My Dashboard': 'Dashibodi Yangu',
    'your own performance only': 'utendaji wako pekee',
    'Inactive visited': 'Inactive waliotembelewa',
    'Waked up': 'Walioamshwa',
    'Forms submitted': 'Fomu zilizowasilishwa',
    'became agents': 'wamekuwa mawakala',
    'waked + won\'t-return': 'walioamshwa + hatarudi',
    'computed from your agent list and forms - nothing to type, nothing to forget':
      'imehesabiwa kutoka orodha yako ya mawakala na fomu - hakuna cha kuandika, hakuna cha kusahau',
    'Your target: inactive agents waked + new agents recruited. Nothing else counts.':
      'Lengo lako: mawakala inactive walioamshwa + mawakala wapya waliosajiliwa. Hakuna kingine kinachohesabika.',
    'New agent - which one?': 'Wakala mpya - ipi?',
    'Pick what you have in front of you.': 'Chagua ulichonacho mbele yako.',
    'Agent recruited ALREADY': 'Wakala AMESHASAJILIWA',
    'type name, acc, branch, phone, location - done': 'andika jina, acc, tawi, simu, mahali - imekamilika',
    'Form of agent TO BE SUBMITTED': 'Fomu ya wakala ITAKAYOWASILISHWA',
    'follows the stages: audit, approval, POS, acc': 'inafuata hatua: ukaguzi, idhini, POS, acc',
    'Confirm his physical location (for the follow-up)': 'Thibitisha mahali alipo (kwa ufuatiliaji)',
    'Two-step verification': 'Uthibitisho wa hatua mbili',
    'Open your authenticator app and type the 6-digit code for IMANI.': 'Fungua app yako ya authenticator kisha andika namba 6 za IMANI.',
    '6-digit code': 'Namba 6 za uthibitisho',
    'Verify': 'Thibitisha',
    'Back to sign in': 'Rudi kuingia',
    'Live KPI status - a KPI already done shows who did it, so nobody repeats it. Work on the ones not ready.':
      'Hali ya KPI papo hapo - KPI iliyokwisha fanywa inaonyesha aliyeifanya, hivyo hakuna anayerudia. Fanyia kazi zile ambazo hazijakamilika.',
    'Master list with live KPI status.': 'Orodha kuu na hali ya KPI papo hapo.',
    'Your OM has not set your targets for': 'OM wako bado hajaweka malengo yako ya',
    'yet - your weighted score will appear here.': 'bado - alama yako ya uzito itaonekana hapa.',
    /* the Downloads window (v2.5) - the entries an officer can actually reach.
     * The management-only reports stay in English, as the CRDB and Locations
     * screens do: the people who read them work in English all day. */
    'Downloads': 'Pakua',
    'Files': 'Faili',
    'Reports to send': 'Ripoti za kutuma',
    'Agents and lists': 'Mawakala na orodha',
    'Officers and months': 'Maofisa na miezi',
    'Lists and files': 'Orodha na faili',
    'Every file this app can produce, in one place. Pick the month, the officer or the day here - nothing depends on which screen you opened first.':
      'Kila faili ambalo mfumo huu unaweza kutoa, mahali pamoja. Chagua mwezi, ofisa au siku hapa - hakuna kinachotegemea ukurasa uliofungua kwanza.',
    'Everything below that needs a month uses this one.': 'Kila kitu hapa chini kinachohitaji mwezi kinatumia huu.',
    'You have no downloads.': 'Hakuna faili la kupakua kwako.',
    'Unserved agents of a month': 'Mawakala wasiohudumiwa wa mwezi',
    'Every agent the bank shows transacting whom nobody served, with his branch and location.':
      'Kila wakala ambaye benki inaonyesha anafanya miamala lakini hakuhudumiwa, na tawi lake na eneo lake.',
    'The bank\'s daily file, month to date': 'Faili la kila siku la benki, mwezi hadi sasa',
    'Day by day, till by till, officer by officer, and both agent lists - the CRDB screen as a workbook.':
      'Siku kwa siku, till kwa till, ofisa kwa ofisa, na orodha zote mbili za mawakala - ukurasa wa CRDB kama faili la Excel.',
    'Acceleration ticks - today': 'Alama za acceleration - leo',
    'Acceleration ticks - this month': 'Alama za acceleration - mwezi huu',
    'Who ticked an agent into his withdraw target today, and whether the file has confirmed it.':
      'Nani aliweka alama kwa wakala aliyefikia lengo lake la withdraw leo, na kama faili limethibitisha.',
    'The same list for the whole month, per officer.': 'Orodha hiyo hiyo kwa mwezi wote, kwa kila ofisa.',
    /* the two office workbooks (v2.6) */
    'Agent withdraw progress, by BDO': 'Maendeleo ya withdraw ya wakala, kwa BDO',
    'Every agent with a withdraw target: what he was given, what he has done, what is left, his bonus and the share finished - with a bar down the last column.':
      'Kila wakala aliyepewa lengo la withdraw: alipewa kiasi gani, amefanya kiasi gani, kimebaki kiasi gani, bonasi yake na asilimia aliyofikia - pamoja na mstari wa rangi kwenye safu ya mwisho.',
    'Inactive and at-risk agents, by BDO': 'Wakala walioacha kufanya kazi na walio hatarini, kwa BDO',
    'Everyone who has gone inactive, and everyone still active who will have been 30 days without a transaction by the end of the month. One sheet for the office, then one per officer.':
      'Kila aliyeacha kufanya kazi, na kila anayeendelea lakini ifikapo mwisho wa mwezi atakuwa amekaa siku 30 bila muamala. Jedwali moja la ofisi, kisha moja kwa kila ofisa.',
    'No withdraw targets yet this month': 'Hakuna malengo ya withdraw mwezi huu bado',
    /* the bank's file is not overruled by the weekly file (v2.6.1) */
    "The bank's own file stands": 'Faili la benki lenyewe linasimama',
    'served ticks this file does not show were kept - CRDB shows those agents transacting this month.':
      'alama za kuhudumia ambazo faili hili halionyeshi zimehifadhiwa - CRDB inaonyesha wakala hao wamefanya miamala mwezi huu.',
    "more agents were marked served from the bank's file.":
      'wakala wengine wameandikwa wamehudumiwa kutoka faili la benki.',
    'Follow-up list of one officer': 'Orodha ya ufuatiliaji ya ofisa mmoja',
    'What he lost, what he has not visited and what is still short of its withdraw target.':
      'Aliowapoteza, ambao hajawatembelea, na ambao hawajafikia lengo la withdraw.',
    'Agents with a physical location': 'Mawakala walio na eneo halisi',
    'Only the agents somebody has actually found and written down, with who entered it and when.':
      'Mawakala ambao mtu amewafikia na kuandika eneo lao, na nani aliandika na lini.',
    'Till performance': 'Utendaji wa till',
    'Every till in the bank\'s file: who holds it, where it sits, what it has served this month - and the ones that have gone quiet, in red.':
      'Kila till katika faili la benki: nani anaishika, iko wapi, imehudumia kiasi gani mwezi huu - na zilizokaa kimya, kwa rangi nyekundu.',
    'Show it here first': 'Ionyeshe hapa kwanza',
    'Officer': 'Ofisa',
    'Sweep': 'Sweep',
    'Pick an officer first': 'Chagua ofisa kwanza',
    'Pick a sweep first': 'Chagua sweep kwanza',
    'No till in the bank file for this month yet': 'Hakuna till katika faili la benki kwa mwezi huu bado',
    'The PDF library has not arrived yet - take the PNG, or try again in a moment':
      'Programu ya PDF haijafika bado - chukua PNG, au jaribu tena baada ya muda mfupi'
  };
  function t(s) { return LANG === 'sw' && SW[s] ? SW[s] : s; }
  function toggleLang() {
    LANG = LANG === 'sw' ? 'en' : 'sw';
    localStorage.setItem('imani_lang', LANG);
    render();
  }

  /* ---------------- helpers ---------------- */
  function elById(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmt(n) { n = Math.round(Number(n) || 0); return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function toast(msg, kind) {
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    elById('toasts').appendChild(el);
    /* `el`, not `t` - `t` is the translator, and reaching for `t.style` here
     * threw every time a toast timed out, so toasts never faded or removed. */
    setTimeout(function () { el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 400); }, 3400);
  }
  /* Top progress bar: any request in flight keeps it visible, so a slow phone
   * network reads as "working" instead of "frozen". */
  var netCount = 0;
  function netBar() {
    var b = elById('netbar');
    if (!b) { b = document.createElement('div'); b.id = 'netbar'; document.body.appendChild(b); }
    return b;
  }
  function netStart() {
    netCount++;
    var b = netBar();
    b.classList.add('on');
    b.style.width = (netCount === 1 ? 12 : 60) + '%';
    clearTimeout(state._netCreep);
    state._netCreep = setTimeout(function () { if (netCount > 0) b.style.width = '82%'; }, 400);
  }
  function netEnd() {
    netCount = Math.max(0, netCount - 1);
    if (netCount) return;
    var b = netBar();
    clearTimeout(state._netCreep);
    b.style.width = '100%';
    setTimeout(function () {
      if (netCount) return;
      b.classList.remove('on');
      setTimeout(function () { if (!netCount) b.style.width = '0'; }, 300);
    }, 180);
  }
  function api(action, opts) {
    opts = opts || {};
    var url = 'api.php?action=' + action + (opts.qs || '');
    /* X-Requested-With is the CSRF token-in-header: the server rejects any
     * POST without it, and no cross-site page can attach it. */
    var init = { method: opts.body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'X-Requested-With': 'imani' } };
    if (opts.body) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
    /* silent = background poll (nav badges): no progress bar, it is not a
     * request the user made and a flickering bar would just look like noise */
    if (!opts.silent) netStart();
    function done() { if (!opts.silent) netEnd(); }
    return fetch(url, init).catch(function () {
      throw new Error(t('No connection - check your internet and try again'));
    }).then(function (r) {
      return r.json().catch(function () { return { error: 'Bad server response' }; }).then(function (d) {
        if (r.status === 401) { state.user = null; render(); throw new Error(d.error || 'Please sign in'); }
        if (!r.ok) {
          var err = new Error(d.error || ('Error ' + r.status)); err.data = d;
          /* the account is blocked until its setup password is replaced - a
           * resumed session never sees the login screen, so ask here too */
          if (d && d.mustChange && !state._pwdForced) pwdModal(true);
          throw err;
        }
        return d;
      });
    }).then(function (d) { done(); return d; }, function (e) { done(); throw e; });
  }
  function can(mod, lvl) {
    if (state.user && state.user.role === 'superadmin') return true;
    var p = state.perms[mod]; return !!(p && p[lvl]);
  }
  /* Mirrors the server: a FIELD user (a BDO who marks his own base) never gets
   * management override powers, even if someone ticks "agents: Edit" for his
   * role in Access Control. Managers = OM / super admin. */
  /* Mirrors is_office_role()/is_field_user()/is_manager() in lib/helpers.php -
   * office roles are managers by ROLE, never by which permission boxes are
   * ticked, so the OM cannot lose the Flags panel by being given a "my base"
   * tick. A BDO still never gains office powers. */
  function isOfficeRole() {
    var r = state.user && state.user.role;
    return r === 'superadmin' || r === 'md' || r === 'om';
  }
  function isFieldUser() {
    if (isOfficeRole()) return false;
    return can('mybase', 'e');
  }
  function isManager() {
    if (isOfficeRole()) return true;
    if (isFieldUser()) return false;
    return can('agents', 'e');
  }
  function initials(n) { var w = ('' + n).match(/[A-Za-z]+/g) || []; return ((w[0] ? w[0][0] : '') + (w[1] ? w[1][0] : '')).toUpperCase() || 'U'; }
  function curMonth() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function isoOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function isoToday() { return isoOf(new Date()); }
  function isoDaysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return isoOf(d); }
  function prettyToday() {
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var d = new Date();
    return days[d.getDay()] + ', ' + d.getDate() + ' ' + mon[d.getMonth()] + ' ' + d.getFullYear();
  }
  /* ---------------- themes: 4 colour palettes x light/dark ----------------
   * Every palette now works in BOTH modes - the colour choice and the light/dark
   * choice are independent, and each dark variant is tuned so every detail stays
   * readable. */
  var PALETTES = [
    { key: 'fire', label: 'Fire orange', sub: 'the original', dot: 'linear-gradient(135deg,#ff5400,#ff9a1f,#ffd84a)' },
    { key: 'green', label: 'Fire green', sub: 'light or dark', dot: 'linear-gradient(135deg,#0b8043,#0f9d58,#57c98a)' },
    { key: 'yellow', label: 'Fire yellow', sub: 'light or dark', dot: 'linear-gradient(135deg,#f9ab00,#ffc93c,#ffe08a)' },
    { key: 'blue', label: 'Fire blue', sub: 'light or dark', dot: 'linear-gradient(135deg,#1557b0,#1a73e8,#6fa8f5)' }
  ];
  function curPal() {
    var p = localStorage.getItem('imani_pal') || 'fire';
    return PALETTES.some(function (x) { return x.key === p; }) ? p : 'fire';
  }
  /* LIGHT IS THE DEFAULT (v1.92). The new look is light; dark stays for
   * anyone who chose it, and that choice is kept on the device. */
  function applyTheme() {
    var pal = curPal();
    var light = localStorage.getItem('imani_theme') !== 'dark';
    document.body.classList.remove('pal-green', 'pal-yellow', 'pal-blue');
    if (pal !== 'fire') document.body.classList.add('pal-' + pal);
    document.body.classList.toggle('light', light);
    /* the phone's own status bar follows the page */
    var tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', light ? '#F0EEEB' : '#1a0e05');
  }
  function setPalette(p) { localStorage.setItem('imani_pal', p); applyTheme(); }
  function toggleTheme() {
    var light = !document.body.classList.contains('light');
    localStorage.setItem('imani_theme', light ? 'light' : 'dark');
    applyTheme();
    renderShell();
  }
  /* picker: 4 palettes, each usable light or dark */
  function themePicker() {
    var pal = curPal();
    var opts = PALETTES.map(function (p) {
      return '<button class="pal-opt' + (p.key === pal ? ' on' : '') + '" data-action="palSet" data-p="' + p.key + '">' +
        '<span class="pal-dot" style="background:' + p.dot + '"></span>' +
        '<span>' + esc(t(p.label)) + '<br><span class="note">' + esc(t(p.sub)) + '</span></span></button>';
    }).join('');
    var isLight = document.body.classList.contains('light');
    openModal('<h2>' + svg('flame') + ' ' + t('Choose theme') + '</h2>' +
      '<p class="note">' + t('Pick the colours you like, then light or dark. Saved on this device.') + '</p>' +
      '<div class="pal-grid">' + opts + '</div>' +
      '<div class="row" style="margin-top:12px;align-items:center"><span class="note">' +
      t('Currently') + ': <b>' + (isLight ? t('Light') : t('Dark')) + '</b></span>' +
      '<div class="spacer"></div><button class="ghost" data-action="toggleTheme">' +
      (isLight ? svg('flame') + ' ' + t('Switch to dark') : svg('eye') + ' ' + t('Switch to light')) + '</button></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
      '<button class="btn" data-action="closeModal">' + t('Done') + '</button></div>');
  }

  /* ---------------- icons (inline SVG, stroke) ---------------- */
  var ICON = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    upload: '<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    dollar: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M14.5 9.3a2.6 2.6 0 0 0-2.5-1.5c-1.5 0-2.6.8-2.6 2s1.1 1.8 2.6 2 2.5.6 2.5 2-1.1 2-2.5 2a2.6 2.6 0 0 1-2.6-1.5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    flame: '<path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-1.5.5-3 1.5-4.5C9 9 10 10 11 10c0-3 1-7 1-7z"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    percent: '<path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    zap: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-8"/><path d="M22 20H2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    alert: '<path d="M12 3l9 16H3z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
    pin: '<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    camera: '<path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
    gallery: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 16l-5-5-6 6-2-2-5 5"/>'
  };
  function svg(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[name] || ICON.grid) + '</svg>';
  }

  /*
   * ===================== THE NAVIGATION =====================
   *
   * Thirteen tabs was a filing cabinet, not a tool: half of them were one
   * screen each, and a man looking for Flags had to remember whether it lived
   * beside Targets or beside Messages.
   *
   * Seven entries, and no role sees more than six of them - an officer gets
   * four. Screens that belong to one job sit together behind sub-tabs rather
   * than each claiming a place in the sidebar, so nothing was removed and
   * nothing has to be hunted for.
   *
   * These keys are NAVIGATION, not permissions. The server's module list is
   * PERM_MODULES below and it has not changed - a nav group is not something
   * you can grant.
   */
  var MODULES = [
    { key: 'dashboard',   label: 'Dashboard',   icon: 'grid' },
    { key: 'mybase',      label: 'My Branch',   icon: 'phone' },
    /*
     * ONE DOORWAY FOR THE AGENT DATABASE (v2.7).
     *
     * Txn Acceleration, Unserved Last Month and Agent Locations each took a
     * nav slot of their own the month it was asked for, so five of twelve
     * entries were single-question screens and three different places
     * answered "who has not been served". They are all lists of agents, so
     * they are all behind Agents now - same screens, same rights, one door.
     */
    { key: 'agents',      label: 'Agents',      icon: 'users' },
    /* the bank's own daily servicing file (v2.0) */
    { key: 'crdb',        label: 'CRDB Daily',  icon: 'chart' },
    { key: 'performance', label: 'Performance', icon: 'percent' },
    { key: 'reports',     label: 'Reports',     icon: 'upload' },
    { key: 'bdos',        label: 'Team',        icon: 'users' },
    /* every file the app can produce, and the only place it produces one (v2.5) */
    { key: 'downloads',   label: 'Downloads',   icon: 'download' },
    { key: 'settings',    label: 'Settings',    icon: 'lock' }
  ];
  /*
   * What a nav entry opens. The first one a user is allowed to see is the one
   * that opens, so the sub-tabs are ordered by what that role does most.
   */
  var TAB_SUBS = {
    mybase:      [['mybase', 'My Agents'], ['visits', 'My Visits'], ['daily', 'Daily Report']],
    /* Activeness sits with the agent list, not in My Branch: waking an agent
     * is work on the agent database, and the OM needs it without being given a
     * 'My Branch' tab that means nothing to him. */
    agents:      [['agents', 'Agent List'], ['activeness', 'Activeness'], ['followup', 'Follow-up'],
                  ['unserved', 'Unserved'], ['race', 'Txn Acceleration'], ['locations', 'Locations']],
    performance: [['fuel', 'Monthly Scores'], ['targets', 'Monthly Targets'], ['flags', 'Flags']],
    reports:     [['upload', 'Upload'], ['commission', 'Commission & Months']],
    settings:    [['data', 'Settings & Data'], ['inbox', 'Messages'], ['admin', 'Admin']]
  };
  /* One screen's own rule, exactly as it was when each had its own tab. */
  function subAllowed(key) {
    if (key === 'agents') return can('agents', 'v') || can('mybase', 'v');
    if (key === 'mybase') return !isOfficeRole() && can('mybase', 'v');
    /* his own record of what he has walked - a field officer's page */
    if (key === 'visits') return !isOfficeRole() && can('mybase', 'v');
    if (key === 'daily') return !isOfficeRole() && can('mybase', 'e');
    if (key === 'activeness') return isManager() || can('mybase', 'v');
    if (key === 'followup') return isManager() || can('mybase', 'v');
    /* the three that used to be tabs of their own - same rule, new home */
    if (key === 'unserved') return isManager() || can('mybase', 'v');
    if (key === 'race') return isManager() || can('mybase', 'v');
    if (key === 'locations') return isManager() || can('mybase', 'v');
    if (key === 'fuel') return isManager();
    if (key === 'targets') return can('targets', 'v');
    if (key === 'flags') return isManager() || can('mybase', 'v');
    if (key === 'upload') return can('upload', 'v');
    if (key === 'commission') return can('commission', 'v');
    if (key === 'data') return isManager();
    if (key === 'inbox') return true;
    if (key === 'admin') return can('admin', 'v');
    return false;
  }
  /*
   * THE PERMISSIONS MATRIX IS THE SERVER'S LIST, NOT THE SIDEBAR.
   *
   * The screen used to be drawn from the navigation, so folding tabs together
   * would have quietly removed Daily Report, Upload, Targets, Commission,
   * Flags, Messages, Data and Admin from the place their permissions are set -
   * and the server would have gone on enforcing rules the OM could no longer
   * see or change.
   */
  var PERM_MODULES = [
    { key: 'dashboard',  label: 'Dashboard',           icon: 'grid' },
    { key: 'mybase',     label: 'My Agent Base',       icon: 'phone' },
    { key: 'daily',      label: 'Daily Report',        icon: 'cal' },
    { key: 'agents',     label: 'Agents',              icon: 'users' },
    { key: 'bdos',       label: 'BDOs',                icon: 'users' },
    { key: 'upload',     label: 'Database Upload',     icon: 'upload' },
    { key: 'targets',    label: 'Monthly Targets',     icon: 'target' },
    { key: 'commission', label: 'Commission & Months', icon: 'dollar' },
    { key: 'flags',      label: 'Flags',               icon: 'alert' },
    { key: 'inbox',      label: 'Messages',            icon: 'mail' },
    { key: 'data',       label: 'Settings & Data',     icon: 'lock' },
    { key: 'admin',      label: 'Admin',               icon: 'lock' }
  ];
  /* The five KPIs both the office and each officer are measured on. */
  var CORE_DEFS = [
    { key: 'serving', label: 'Serving', icon: 'users', hint: 'unique agents served' },
    { key: 'float', label: 'Float', icon: 'dollar', hint: 'float from SERVED agents only' },
    { key: 'visits', label: 'Agent Visits', icon: 'target', hint: 'visits (YES)' },
    { key: 'apk', label: 'Agent APK', icon: 'rotate', hint: 'on required APK version' },
    /* A NET, for the office and for the officer alike: the ones woken less
       the ones that fell asleep. See bdo_net_active() in lib/helpers.php. */
    { key: 'activeness', label: 'Agent Activeness', icon: 'zap', hint: 'net: woken (inactive -> active) less those that fell asleep' }
  ];
  /* Growing the round is a PERSON's target, never an office one - the office
   * does not gain agents, officers do. It must therefore sit in TARGET_DEFS
   * and NOT in OFFICE_DEFS: the office screen validates its weights against
   * the server's own office KPI list, so a sixth row here would push that
   * total past 100 and refuse every save. */
  var TARGET_DEFS = CORE_DEFS.concat([
    { key: 'base', label: 'Base growth', icon: 'users', hint: 'agents added beyond where he ended' },
    /* all or nothing: an agent counts only once he reaches his own
     * withdraw target, so this is a count of agents who finished */
    { key: 'accel', label: 'Transaction Acceleration', icon: 'zap', hint: 'agents who reached 100% of their withdraw target' }
  ]);
  /* Office KPIs = the five + transaction acceleration. Withdraw VOLUME used to
   * sit here; it answered how much was withdrawn, which the campaign does not
   * ask, and one large agent could carry a month in which nobody finished. */
  var OFFICE_DEFS = CORE_DEFS.concat([
    { key: 'accel', label: 'Transaction Acceleration', icon: 'zap', hint: 'agents who reached 100% of their withdraw target' }
  ]);

  function skeletonHtml() {
    var c = ''; for (var i = 0; i < 4; i++) c += '<div class="skel skel-card"></div>';
    var l = ''; for (var j = 0; j < 5; j++) l += '<div class="skel skel-line" style="width:' + (92 - j * 10) + '%"></div>';
    return '<div class="grid cards" style="margin-bottom:16px">' + c + '</div><div class="panel">' + l + '</div>';
  }
  function emptyState(icon, title, msg) {
    return '<div class="empty">' + svg(icon) + '<b>' + esc(title) + '</b>' + (msg ? '<div>' + esc(msg) + '</div>' : '') + '</div>';
  }
  function roleLabel(r) {
    return r === 'superadmin' ? 'Super Admin' : r === 'md' ? 'Managing Director' : r === 'om' ? 'Operational Manager' : r === 'bdo' ? 'BDO' : r;
  }

  /* ---------------- boot / shell ---------------- */
  function boot() {
    applyTheme();
    watchFieldLabels();   /* ties every field's label to its control, for ever after */
    api('me').then(function (d) { state.user = d.user; state.perms = d.perms; state.serverVersion = d.serverVersion; state.accelOpen = !!d.accelClaimsOpen; state.tab = defaultTab(); render(); })
      .catch(function () { state.user = null; render(); });
  }
  function defaultTab() {
    /* Admin is a screen inside Settings now, so landing there means naming
     * both - otherwise the super admin opens Settings & Data every morning. */
    if (state.user && state.user.role === 'superadmin') {
      state._sub = state._sub || {};
      state._sub.settings = 'admin';
      return 'settings';
    }
    var tabs = visibleModules();
    return tabs.length ? tabs[0].key : 'dashboard';
  }
  function render() {
    if (!state.user) { renderLogin(); return; }
    renderShell();
    refreshBadges();
    /*
     * A PULSE. The badges - and the office notice riding on them - used to be
     * read once, at sign-in, so a notice posted at ten reached a man who signed
     * in at eight only when he next reloaded the app. Every five minutes now,
     * with the fuel alarm, which is meant to be current 'as of today'.
     */
    if (!state._liveTimer) {
      state._liveTimer = setInterval(function () {
        if (!state.user) return;
        refreshBadges();
      }, 5 * 60 * 1000);
    }
  }
  /* Counts behind the nav badges. Fetched quietly in the background and painted
   * straight into the existing nav - re-rendering the shell here would re-fetch
   * whatever tab the user is reading. A failure must never blank the app, so
   * both branches swallow their errors. */
  function refreshBadges() {
    if (!state.user) return;
    Promise.all([
      api('messages_unread', { silent: true }).then(function (d) {
        state.unreadMsgs = d.unread || 0;
        /* A warning the office has posted must reach a man mid-shift, not when
         * he next happens to reload - so it repaints in place. */
        state.notice = d.notice || null;
        state.branchShare = d.branchShare || null;
        paintNotice();
        paintBranchShare();
      }, function () {}),
      isFieldUser()
        ? api('my_flags', { silent: true }).then(function (d) { state.pendingFlags = d.pending || 0; }, function () {})
        : Promise.resolve()
    ]).then(paintBadges);
  }
  function paintBadges() {
    if (!state.user) return;
    /* Messages lives under Settings now and Flags under Performance, so the
     * badge belongs on the group - a count on a tab that no longer exists is
     * a count nobody ever sees. */
    var counts = [['settings', state.unreadMsgs || 0, ''], ['performance', isFieldUser() ? (state.pendingFlags || 0) : 0, ' bad']];
    counts.forEach(function (x) {
      var item = document.querySelector('.nav-item[data-tab="' + x[0] + '"]');
      if (!item) return;
      var b = item.querySelector('.navbadge');
      if (!x[1]) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'navbadge' + x[2]; item.appendChild(b); }
      b.textContent = x[1] > 99 ? '99+' : x[1];
    });
    /* the phone bar carries the same counts - and whatever it hides behind More
     * rolls up onto the More button, so nothing waits unseen */
    var hidden = 0;
    counts.forEach(function (x) {
      var slot = document.querySelector('.botnav .bn-item[data-tab="' + x[0] + '"] .bn-ic');
      if (!slot) { hidden += x[1]; return; }
      var d = slot.querySelector('.bn-dot');
      if (!x[1]) { if (d) d.remove(); return; }
      if (!d) { d = document.createElement('span'); d.className = 'bn-dot' + x[2]; slot.appendChild(d); }
      d.textContent = x[1] > 9 ? '9+' : x[1];
    });
    var moreIc = document.querySelector('.botnav .bn-item[data-action="moreNav"] .bn-ic');
    if (moreIc) {
      var md = moreIc.querySelector('.bn-dot');
      if (!hidden) { if (md) md.remove(); }
      else {
        if (!md) { md = document.createElement('span'); md.className = 'bn-dot bad'; moreIc.appendChild(md); }
        md.textContent = hidden > 9 ? '9+' : hidden;
      }
    }
  }
  /*
   * THE SIGN-IN FRAME (v1.92): the orange brand panel beside the form on a wide
   * screen, a short orange band above it on a phone. Sign-in and the 2FA step
   * share it, so the second step looks like part of the first.
   */
  function loginFrame(inner) {
    return '<div class="login"><div class="login-card">' +
      '<div class="login-art">' +
      '<div class="la-brand"><span class="la-mark">I</span><span>IMANI SUPERDEALER</span></div>' +
      '<div class="la-copy"><h2>' + t('Every agent in your branch, in one place.') + '</h2>' +
      '<p>' + t('Serve, visit and wake agents, and see where you stand this month.') + '</p></div>' +
      '<div class="la-foot">' + t('Business Management Platform') + '</div>' +
      '</div>' +
      '<div class="box">' + inner + '</div>' +
      '</div></div>';
  }
  function renderLogin() {
    elById('app').innerHTML = loginFrame(
      '<h1>' + t('Welcome back') + '</h1>' +
      '<p class="hint">' + t('Sign in with your BDO or OM account.') + '</p>' +
      '<form id="loginForm">' +
      '<div class="field"><label>' + t('Username') + '</label><input id="lUser" autocomplete="username"></div>' +
      '<div class="field"><label>' + t('Password') + '</label><div class="pwwrap"><input id="lPass" type="password" autocomplete="current-password">' +
      '<button type="button" class="pweye" data-action="togglePw" data-for="lPass" aria-label="Show password">' + svg('eye') + '</button></div></div>' +
      '<button class="btn" type="submit">' + t('Sign in') + '</button>' +
      '<div class="err" id="lErr"></div>' +
      '<div class="login-lang"><button type="button" class="ghost tiny" data-action="toggleLang">' + (LANG === 'sw' ? 'English' : 'Swahili') + '</button></div>' +
      '</form>');
    var f = elById('lUser'); if (f) f.focus();
  }
  /* Second sign-in step when the account has 2FA: the 6-digit authenticator code. */
  function render2fa() {
    elById('app').innerHTML = loginFrame(
      '<div class="login-ic">' + svg('lock') + '</div>' +
      '<h1>' + t('Two-step verification') + '</h1>' +
      '<p class="hint">' + t('Open your authenticator app and type the 6-digit code for IMANI.') + '</p>' +
      '<form id="twofaForm">' +
      '<div class="field"><label>' + t('6-digit code') + '</label>' +
      '<input id="lCode" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" placeholder="000000" style="text-align:center;letter-spacing:6px;font-size:20px;font-weight:800"></div>' +
      '<button class="btn" type="submit">' + t('Verify') + '</button>' +
      '<div class="err" id="lErr"></div>' +
      '<div class="login-lang"><button type="button" class="ghost tiny" data-action="backToLogin">' + t('Back to sign in') + '</button></div>' +
      '</form>');
    var f = elById('lCode'); if (f) f.focus();
  }
  function do2fa() {
    api('login_2fa', { body: { code: elById('lCode').value.trim() } })
      .then(function (d) { state.user = d.user; state.perms = d.perms; state.serverVersion = d.serverVersion; state.accelOpen = !!d.accelClaimsOpen; state.tab = defaultTab(); render(); })
      .catch(function (e) { var el = elById('lErr'); if (el) el.textContent = e.message; });
  }
  /* 2FA enrolment: QR (or manual key) + a code to prove the scan worked. */
  function totpSetupModal(d) {
    openModal('<h2>' + svg('lock') + ' Enable 2FA</h2>' +
      '<p class="note">1. Install <b>Google Authenticator</b> (or Authy / Microsoft Authenticator).<br>' +
      '2. Scan this QR code - or type the manual key.<br>' +
      '3. Enter the 6-digit code the app shows to confirm.</p>' +
      '<div id="qrBox" style="background:#fff;padding:10px;border-radius:12px;width:180px;margin:12px auto"></div>' +
      '<p class="note" style="word-break:break-all;text-align:center">Manual key: <b>' + esc(d.secret) + '</b></p>' +
      '<div class="field"><label>6-digit code from the app</label>' +
      '<input id="tfCode" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" placeholder="000000"></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
      '<button class="ghost" data-action="closeModal">Cancel</button>' +
      '<button class="btn" data-action="totpEnable">Turn on 2FA</button></div>');
    if (window.QRCode) { try { new QRCode(elById('qrBox'), { text: d.uri, width: 160, height: 160 }); } catch (e) { elById('qrBox').style.display = 'none'; } }
    else elById('qrBox').style.display = 'none';
    var f = elById('tfCode'); if (f) f.focus();
  }
  /* Which tabs the user sees. BDOs get the Agents tab too (restricted columns,
   * enforced by the server) so the uploaded list is visible to everyone. */
  /*
   * WHICH ENTRIES THIS USER GETS - and what each one should be called.
   *
   * A group with only one screen open to this user is NAMED AFTER THAT SCREEN.
   * An officer who may see nothing under Performance but Flags should be shown
   * a tab that says Flags; a tab called 'Performance' that turns out to hold
   * one unrelated-sounding page is how people decide an app is confusing. The
   * OM, who has three screens under it, still sees 'Performance'.
   */
  function visibleModules() {
    var iconFor = {};
    PERM_MODULES.forEach(function (m) { iconFor[m.key] = m.icon; });
    var out = [];
    MODULES.forEach(function (m) {
      var subs = TAB_SUBS[m.key];
      if (subs) {
        var ok = subs.filter(function (x) { return subAllowed(x[0]); });
        if (!ok.length) return;
        if (ok.length === 1) {
          out.push({ key: m.key, label: ok[0][1], icon: iconFor[ok[0][0]] || m.icon });
        } else {
          out.push(m);
        }
        return;
      }
      if (m.key === 'dashboard' && (can('dashboard', 'v') || can('mybase', 'v'))) out.push(m);
      /* the bank's file: office roles always, anybody else by the tick (v2.5) */
      if (m.key === 'crdb' && (isManager() || can('crdb', 'v') || can('mybase', 'v'))) out.push(m);
      if (m.key === 'downloads' && dlTabs().length) out.push(m);
      /* the officer window - the team leader above all, since approving route
       * plans and float shortages is his job */
      if (m.key === 'bdos' && (isManager() || (!isFieldUser() && can('reports', 'v')))) out.push(m);
    });
    return out;
  }
  function renderShell() {
    var tabs = visibleModules();
    if (!tabs.some(function (m) { return m.key === state.tab; })) state.tab = tabs.length ? tabs[0].key : 'dashboard';
    /* Nav badges replace the panels that used to shout from the dashboard:
     * unread messages and flags still waiting for the BDO's answer. */
    var nav = tabs.map(function (m) {
      var n = m.key === 'inbox' ? (state.unreadMsgs || 0)
            : m.key === 'flags' ? (isFieldUser() ? (state.pendingFlags || 0) : 0) : 0;
      var badge = n ? '<span class="navbadge' + (m.key === 'flags' ? ' bad' : '') + '">' + (n > 99 ? '99+' : n) + '</span>' : '';
      return '<button class="nav-item' + (m.key === state.tab ? ' active' : '') + '"' +
        (m.key === state.tab ? ' aria-current="page"' : '') +
        ' data-action="tab" data-tab="' + m.key + '">' +
        svg(m.icon) + '<span>' + esc(t(m.label)) + '</span>' + badge + '</button>';
    }).join('');
    elById('app').innerHTML =
      /* The first thing a keyboard or screen-reader user meets. Without it he
       * tabs through the whole navigation on every single page change before
       * reaching the thing he came for. Invisible until focused. */
      '<a class="skip-link" href="#main">' + t('Skip to the page') + '</a>' +
      '<div class="shell"><aside class="sidebar">' +
      '<div class="sb-brand"><div class="sb-mark"><span class="sb-letter">I</span></div><div class="sb-title">IMANI <br>SUPERDEALER<small>Business Management</small></div></div>' +
      '<div class="today-chip">' + svg('cal') + '<span>' + esc(prettyToday()) + '</span></div>' +
      nav +
      '<div class="sb-foot"><div class="sb-user"><span class="avatar">' + esc(initials(state.user.name)) + '</span>' +
      '<div><b>' + esc(state.user.name) + '</b><small>' + esc(roleLabel(state.user.role)) + '</small></div></div>' +
      '<div class="sb-actions"><button class="ghost tiny" id="themeBtn" data-action="themePick" title="' + esc(t('Choose theme')) + '">' +
      svg('flame') + ' ' + t('Theme') + '</button>' +
      '<button class="ghost tiny" data-action="toggleLang" title="Language">' + (LANG === 'sw' ? 'EN' : 'SW') + '</button>' +
      '<button class="ghost tiny" data-action="pwd">' + t('Password') + '</button>' +
      '<button class="ghost tiny" data-action="logout">' + t('Sign out') + '</button></div></div>' +
      '</aside><main class="main" id="main" tabindex="-1"><div id="view"></div></main></div>' +
      bottomNavHtml(tabs);
    renderTab();
  }

  /* ---------------- BOTTOM NAV (phones) ----------------
   * A BDO works this app one-handed, standing in front of an agent. On a phone
   * the sidebar collapsed into a top bar, which put every tab at the far end of
   * his thumb. These four sit where the thumb already rests; everything else
   * lives behind More, which carries the badges of whatever it hides so a
   * pending flag or an unread message is never buried silently.
   *
   * Desktop is untouched - this is display:none above the phone breakpoint. */
  var BOTNAV_MAX = 4;
  /* Five labels across a 375px phone: the sidebar wording truncates ("My Agent
   * B..."), so the bar gets its own short forms. Same destination, fewer
   * letters - a truncated label teaches nobody anything. */
  var BOTNAV_SHORT = {
    mybase: 'My Base', daily: 'Report', agents: 'Agents', dashboard: 'Home', crdb: 'CRDB',
    downloads: 'Files',
    bdos: 'BDOs', inbox: 'Messages', upload: 'Upload',
    targets: 'Targets', commission: 'Commission', data: 'Settings'
  };
  function botLabel(m) { return t(BOTNAV_SHORT[m.key] || m.label); }
  function botBadge(key) {
    if (key === 'settings') return state.unreadMsgs || 0;
    if (key === 'performance') return isFieldUser() ? (state.pendingFlags || 0) : 0;
    return 0;
  }
  function bottomNavHtml(tabs) {
    if (!tabs.length) return '';
    var primary = tabs.slice(0, BOTNAV_MAX);
    var rest = tabs.slice(BOTNAV_MAX);
    /* keep the active tab reachable: if the user is inside a More tab, swap it
       into the last primary slot so the bar always shows where he is */
    if (rest.some(function (m) { return m.key === state.tab; })) {
      var cur = rest.filter(function (m) { return m.key === state.tab; })[0];
      rest = rest.filter(function (m) { return m.key !== state.tab; }).concat([primary[primary.length - 1]]);
      primary = primary.slice(0, primary.length - 1).concat([cur]);
    }
    function item(m) {
      var n = botBadge(m.key);
      return '<button class="bn-item' + (m.key === state.tab ? ' active' : '') + '"' +
        (m.key === state.tab ? ' aria-current="page"' : '') +
        ' data-action="tab" data-tab="' + m.key + '">' +
        '<span class="bn-ic">' + svg(m.icon) +
        (n ? '<span class="bn-dot' + (m.key === 'flags' ? ' bad' : '') + '">' + (n > 9 ? '9+' : n) + '</span>' : '') +
        '</span><span class="bn-lb">' + esc(botLabel(m)) + '</span></button>';
    }
    var moreCount = 0;
    rest.forEach(function (m) { moreCount += botBadge(m.key); });
    var more = rest.length
      ? '<button class="bn-item" data-action="moreNav">' +
        '<span class="bn-ic">' + svg('grid') +
        (moreCount ? '<span class="bn-dot bad">' + (moreCount > 9 ? '9+' : moreCount) + '</span>' : '') +
        '</span><span class="bn-lb">' + t('More') + '</span></button>'
      : '';
    return '<nav class="botnav" aria-label="' + esc(t('Main navigation')) + '">' +
      primary.map(item).join('') + more + '</nav>';
  }
  function moreNavSheet() {
    var tabs = visibleModules();
    var shown = {};
    document.querySelectorAll('.botnav .bn-item[data-tab]').forEach(function (b) { shown[b.getAttribute('data-tab')] = 1; });
    var rest = tabs.filter(function (m) { return !shown[m.key]; });
    openModal('<h2>' + svg('grid') + ' ' + t('All sections') + '</h2>' +
      '<div class="morelist">' +
      rest.map(function (m) {
        var n = botBadge(m.key);
        return '<button class="more-item" data-action="tab" data-tab="' + m.key + '">' +
          svg(m.icon) + '<span style="flex:1;text-align:left">' + esc(t(m.label)) + '</span>' +
          (n ? '<span class="navbadge' + (m.key === 'flags' ? ' bad' : '') + '">' + n + '</span>' : '') + '</button>';
      }).join('') +
      '</div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
      '<button class="ghost" data-action="closeModal">' + t('Close') + '</button></div>');
  }
  /*
   * A LABEL THE SCREEN READER CAN ALSO SEE.
   *
   * Every field in the app is written as .field > label + input, which LOOKS
   * labelled and reads correctly to a sighted user - but the label was never
   * tied to its control, so a screen reader announced nine of them on the
   * dashboard alone as just "edit text", with no idea what to type. Rather
   * than hand-editing a hundred render sites (and every future one), the pairs
   * are tied together after the fact, wherever they appear - views, modals,
   * panels loaded later.
   */
  var _lblSeq = 0;
  function linkFieldLabels(root) {
    var r = root || document;
    r.querySelectorAll('.field').forEach(function (f) {
      var lab = f.querySelector('label');
      if (!lab || lab.getAttribute('for')) return;
      var ctl = f.querySelector('input, select, textarea');
      if (!ctl) return;
      if (!ctl.id) ctl.id = 'fld_' + (++_lblSeq);
      lab.setAttribute('for', ctl.id);
    });
    /* A HEADER CELL HAS TO SAY WHAT IT HEADS. This app is mostly tables - the
     * agent round, the officer window, the flags. Without scope a screen
     * reader reads a cell as a bare value with no column name, which in a
     * table of numbers is no information at all. */
    r.querySelectorAll('th:not([scope])').forEach(function (th) {
      th.setAttribute('scope', th.closest('tbody') ? 'row' : 'col');
    });
  }
  /* Views render asynchronously and modals appear on their own schedule, so
   * watch instead of trying to call this from every render path. */
  function watchFieldLabels() {
    linkFieldLabels(document);
    if (!window.MutationObserver) return;
    var pending = null;
    new MutationObserver(function () {
      clearTimeout(pending);
      pending = setTimeout(function () { linkFieldLabels(document); }, 60);
    }).observe(document.body, { childList: true, subtree: true });
  }

  function renderTab() {
    var v = elById('view'); if (!v) return;
    /* THE VIEW IS BEING REBUILT, SO ANY OPEN DIALOG IS STALE BY DEFINITION. */
    closeModal();
    v.innerHTML = skeletonHtml();
    /* Re-read on every screen change, so what a man is told about the office
     * is never older than the last thing he tapped. */
    refreshBadges();
    var subs = TAB_SUBS[state.tab];
    if (!subs) { renderOne(state.tab, v); return; }
    var allowed = subs.filter(function (x) { return subAllowed(x[0]); });
    if (!allowed.length) { v.innerHTML = '<p class="note">' + t('Nothing here for your role.') + '</p>'; return; }
    state._sub = state._sub || {};
    var cur = state._sub[state.tab];
    if (!cur || !allowed.some(function (x) { return x[0] === cur; })) cur = allowed[0][0];
    state._sub[state.tab] = cur;
    /* one screen behind a group needs no chips - a single chip is furniture */
    var chips = allowed.length > 1
      ? '<div class="row subtabs" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">' +
        allowed.map(function (x) {
          return '<button class="role-chip' + (x[0] === cur ? ' active' : '') +
            '" data-action="subTab" data-s="' + x[0] + '">' + t(x[1]) +
            (subBadge(x[0]) ? ' <span class="pill bad">' + subBadge(x[0]) + '</span>' : '') + '</button>';
        }).join('') + '</div>'
      : '';
    v.innerHTML = chips + '<div id="subview"></div>';
    /* six chips do not fit a phone, and the row is redrawn on every tap - so
     * without this the officer taps Locations and the row jumps back to Agent
     * List, leaving no sign of where he actually is. */
    var actChip = v.querySelector('.subtabs .role-chip.active');
    if (actChip && actChip.scrollIntoView) {
      try { actChip.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {}
    }
    renderOne(cur, elById('subview'));
  }
  /* the count that used to sit on a tab now sits on its chip */
  function subBadge(key) {
    if (key === 'inbox') return state.unreadMsgs || 0;
    if (key === 'flags') return 0;
    return 0;
  }
  function renderOne(key, v) {
    if (!v) return;
    if (key === 'dashboard') viewDashboard(v);
    else if (key === 'agents') viewAgents(v);
    else if (key === 'activeness') viewActiveness(v);
    else if (key === 'followup') viewFollowup(v);
    else if (key === 'race') viewRace(v);
    else if (key === 'unserved') viewUnserved(v);
    else if (key === 'crdb') viewCrdb(v);
    else if (key === 'downloads') viewDownloads(v);
    else if (key === 'locations') viewLocations(v);
    else if (key === 'fuel') viewFuel(v);
    else if (key === 'mybase') viewMyBase(v);
    else if (key === 'visits') viewMyVisits(v);
    else if (key === 'daily') viewDaily(v);
    else if (key === 'data') viewData(v);
    else if (key === 'inbox') viewInbox(v);
    else if (key === 'bdos') viewBdos(v);
    /* same tab, two pages: the OM audits everyone, a BDO answers for himself */
    else if (key === 'flags') { if (isManager()) viewFlags(v); else viewMyFlags(v); }
    else if (key === 'upload') { viewUpload(v); if (isManager()) setTimeout(reportBdosLoad, 0); }
    else if (key === 'targets') viewTargets(v);
    else if (key === 'commission') viewCommission(v);
    else if (key === 'admin') viewAdmin(v);
  }

  /* ---------------- auth actions ---------------- */
  function doLogin() {
    api('login', { body: { username: elById('lUser').value.trim(), password: elById('lPass').value } })
      .then(function (d) {
        if (d.need2fa) { render2fa(); return; }
        state.user = d.user; state.perms = d.perms; state.serverVersion = d.serverVersion; state.accelOpen = !!d.accelClaimsOpen; state.tab = defaultTab(); render();
        /* still on the shared setup password: the server will refuse
         * everything else, so ask for a new one straight away */
        if (d.mustChange) pwdModal(true);
      })
      .catch(function (e) { elById('lErr').textContent = e.message; });
  }
  function doLogout() {
    api('logout', { body: {} }).catch(function () { }).then(function () { state.user = null; render(); });
  }
  /* `forced` = his account still carries the shared setup password. The server
   * refuses every other action until he replaces it, so the dialog offers no
   * way out - a Cancel button here would only produce a dead app. */
  function pwdModal(forced) {
    state._pwdForced = !!forced;
    openModal((forced
        ? '<h2>' + svg('lock') + ' ' + t('Set your own password') + '</h2>' +
          '<p class="note">' + t('Your account still uses the shared setup password, which is not private - anyone who knows it can sign in as you. Choose your own before continuing.') + '</p>'
        : '<h2>Change password</h2>') +
      '<div class="field"><label>' + (forced ? t('Setup password') : t('Current password')) + '</label><input id="cpCur" type="password"></div>' +
      '<div class="field"><label>' + t('New password (min 8)') + '</label><input id="cpNew" type="password"></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
      (forced ? '' : '<button class="ghost" data-action="closeModal">Cancel</button>') +
      '<button class="btn" data-action="pwdSave">' + (forced ? t('Set it and continue') : 'Update') + '</button></div>');
  }
  function pwdSave() {
    api('change_password', { body: { current: elById('cpCur').value, new: elById('cpNew').value } })
      .then(function () {
        closeModal();
        toast(t('Password updated'), 'ok');
        if (state._pwdForced) { state._pwdForced = false; render(); }   /* the app was blocked until now */
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }

  /* ---------------- dashboard ---------------- */
  /* Time-of-day greeting on the EAT (+3 Nairobi) business clock. */
  function greetingLine() {
    var h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Nairobi' }).format(new Date()));
    var g = h < 12 ? t('Good morning') : h < 17 ? t('Good afternoon') : t('Good evening');
    var first = (state.user && state.user.name ? state.user.name : '').split(' ')[0] || (state.user ? state.user.username : '');
    /* sentence case and no emoji - the new look greets, it does not shout */
    first = first ? first.charAt(0).toUpperCase() + first.slice(1).toLowerCase() : '';
    return '<div class="greet">' + g + (first ? ', ' + esc(first) : '') + '</div>';
  }
  /* BDO: HIS OWN performance only - no office KPIs, no office targets. */
  /* His report days for a month: OK / LATE / MISS per elapsed working day.
   * Shared by the BDO dashboard and the management Reports tab. */
  /* `mine` = one officer looking at his own month. Then the BDO-name column is
   * his own name repeated once, and the float he typed - which used to live in
   * a title tooltip, i.e. nowhere on a phone - goes inside the day cell. */
  function reportDaysMatrix(dr, month, mine) {
    var byKey = {};
    (dr.reports || []).forEach(function (r) { byKey[r.bdo + '|' + r.date] = r; });
    var today = dr.today, days = [];
    var dim = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
    for (var i = 1; i <= dim; i++) {
      var ds = month + '-' + String(i).padStart(2, '0');
      if (ds > today) break;
      days.push(ds);
    }
    var shown = days.slice(-10);
    var head = (mine ? '' : '<th>BDO</th>') + shown.map(function (ds) {
      return '<th>' + Number(ds.slice(8)) + '<div class="note">' + DAY_NAMES[isoDow(ds)] + '</div></th>';
    }).join('');
    var body = (dr.bdos || []).map(function (b) {
      var cells = shown.map(function (ds) {
        var wd = (b.workingDays || []).indexOf(isoDow(ds)) >= 0;
        var r = byKey[b.username + '|' + ds];
        if (r) {
          var cls = r.late ? 'gold' : 'ok';
          return '<td><span class="pill ' + cls + '"' + (mine ? '' : ' title="Float ' + fmt(r.float) + '"') + '>' +
            (r.late ? 'LATE' : 'OK') + '</span>' +
            (mine ? '<div class="note">' + fmt(r.float) + '</div>' : '') + '</td>';
        }
        if (!wd) return '<td><span class="pill dim">-</span></td>';
        return '<td><span class="pill bad" title="' + esc(t('No report on a working day')) + '">MISS</span></td>';
      }).join('');
      return '<tr>' + (mine ? '' : '<td>' + esc(b.name) + '</td>') + cells + '</tr>';
    }).join('') || '<tr><td colspan="' + (shown.length + (mine ? 0 : 1)) + '" class="note">' + t('No report days yet.') + '</td></tr>';
    return { head: head, body: body, days: shown.length };
  }
  /* HIS ONE PAGE: how is MY day and MY month going, and where do I stand.
   * The Team tab used to hold the second half of that answer - his high-earner
   * value and the whole-team board - which meant two tabs to learn one thing,
   * and his weighted score rendered in both places. It is all here now. His
   * flags stay in the Flags tab (it carries the red badge), his report days sit
   * beside the Daily Report he writes, and messages only in Messages. */
  function personalDashboard(v) {
    var calls = [api('base'), api('my_live_today'), api('bdo_rank_public'),
                 isSpecial() ? api('specialist_summary') : Promise.resolve(null)];
    Promise.all(calls).then(function (rr) {
      var d = rr[0], live = rr[1], wrk = rr[2], sum = rr[3];
      /* remembered for the recruit form, which asks for a branch and must not
       * let him type one that is not his */
      if (d.branches) state._myBranches = d.branches;
      /* HIS day so far - read-only motivation feed, updates as he works */
      var KL = { served: 'Served', visit: 'Visit', apk: 'APK', active: 'Activeness' };
      var liveFeed = (live.marks || []).slice(0, 12).map(function (m) {
        var pill = m.kpi === 'served' ? 'ok' : m.kpi === 'active' ? 'gold' : 'fire';
        return '<div class="tg-row"><b style="min-width:44px">' + esc(m.time) + '</b>' +
          '<span class="pill ' + pill + '">' + (KL[m.kpi] || m.kpi) + '</span>' +
          '<span style="flex:1">' + esc(m.agent) + ' <span class="note">' + esc(m.acc) + '</span></span></div>';
      }).join('');
      var todayTotal = live.perKpi.served + live.perKpi.visit + live.perKpi.apk + live.perKpi.active;
      var livePanel =
        '<div class="panel"><h2>' + svg('zap') + t('My day so far') + ' <span class="pill fire">' + esc(live.now) + ' EAT</span>' +
        (todayTotal ? ' <span class="pill ok">' + fmt(todayTotal) + ' ' + t('done') + '</span>' : '') + '</h2>' +
        '<div class="grid cards" style="margin-bottom:10px">' +
        card('check', t('Served today'), fmt(live.perKpi.served)) +
        card('target', t('Visits today'), fmt(live.perKpi.visit)) +
        card('rotate', 'APK ' + t('today'), fmt(live.perKpi.apk)) +
        card('zap', t('Activeness today'), fmt(live.perKpi.active)) +
        '</div>' +
        (liveFeed || '<div class="note">' + t('Nothing yet today - your first tick will show here the moment you make it. Twende kazi! 💪') + '</div>') +
        /* THE TEAM'S DAY beside his own. A number climbing next to yours is
         * worth more than any reminder - he can see the office total, how many
         * colleagues are out, and where he sits among them. */
        (function () {
          var T = live.team;
          if (!T || !T.workers) return '';
          var lead = T.myRank === 1 && T.myTotal > 0;
          return '<div class="tg-row" style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px">' +
            '<span class="pill fire">' + t('TEAM TODAY') + '</span>' +
            '<span style="flex:1">' +
              '<b>' + fmt(T.total) + '</b> ' + t('KPIs done by the team') +
              ' <span class="note">(' + t('you') + ' ' + fmt(T.myTotal) + ' &middot; ' +
              T.workers + ' ' + t('BDOs out today') + ')</span>' +
              '<div class="note">' +
                t('Served') + ' ' + fmt(T.perKpi.served) + ' &middot; ' +
                t('Visit') + ' ' + fmt(T.perKpi.visit) + ' &middot; APK ' + fmt(T.perKpi.apk) + ' &middot; ' +
                t('Activeness') + ' ' + fmt(T.perKpi.active) +
              '</div>' +
            '</span>' +
            (lead
              ? '<span class="pill ok">' + t('You are leading today') + ' 🔥</span>'
              : '<span class="pill ' + (T.myRank <= 3 ? 'gold' : 'dim') + '">#' + T.myRank + ' ' + t('of') + ' ' + T.workers +
                (T.top && !T.top.me ? ' &middot; ' + esc(T.top.name) + ' ' + fmt(T.top.total) : '') + '</span>') +
            '</div>';
        })() +
        '</div>';

      var cards;
      if (sum) {
        /* activeness specialist: computed straight from his taps + forms */
        cards = card('users', t('Inactive visited'), fmt(sum.inactiveVisited), t('waked + won\'t-return')) +
          card('zap', t('Waked up'), fmt(sum.waked)) +
          card('alert', t('Won\'t return'), fmt(sum.wontReturn)) +
          card('check', t('Forms submitted'), fmt(sum.formsSubmitted), t('became agents') + ': ' + fmt(sum.recruited));
      } else {
        /*
         * HOW FAR HE HAS GOT, AND WHAT IS STILL IN FRONT OF HIM.
         *
         * Priority / Total Base / My Served / Month said almost nothing he could
         * act on: two counts of the same round, his own tally, and a month he can
         * already read in the line above these cards. What he asks every morning
         * is how much of his branch is still waiting - so every card now carries
         * the number done AND the number left.
         *
         * Served and visited count work by ANYBODY: an agent the partner already
         * served is not a door he needs to walk to. His weighted score is still
         * his own marks only - that is the panel underneath.
         */
        var pg = d.progress || {};
        var left = function (all, done) { var n = (all || 0) - (done || 0); return n > 0 ? n : 0; };
        var share = function (done, all) {
          return all > 0 ? ' - ' + Math.round((done || 0) / all * 100) + '% ' + t('done') : '';
        };
        /* v1.93: the same five numbers, each with a bar for how far along */
        cards =
          kpiTile('check', t('Served'), fmt(pg.served || 0), pg.served, pg.base,
               fmt(left(pg.base, pg.served)) + ' ' + t('still to serve')) +
          kpiTile('target', t('Visited'), fmt(pg.visited || 0), pg.visited, pg.base,
               fmt(left(pg.base, pg.visited)) + ' ' + t('still to visit')) +
          kpiTile('zap', t('Active'), fmt(pg.active || 0), pg.active, pg.base,
               fmt(pg.inactive || 0) + ' ' + t('inactive') +
               (pg.nostatus ? ' &middot; ' + fmt(pg.nostatus) + ' ' + t('no status') : '')) +
          kpiTile('percent', t('Acceleration'), fmt(pg.accelDone || 0), pg.accelDone, pg.accelTarget || null,
               !pg.accelTarget
                 ? t('no withdraw targets in the file yet')
                 : left(pg.accelTarget, pg.accelDone) === 0
                   ? t('all') + ' ' + fmt(pg.accelTarget) + ' ' + t('done')
                   : fmt(left(pg.accelTarget, pg.accelDone)) + ' ' + t('of') + ' ' + fmt(pg.accelTarget) + ' ' + t('still short')) +
          kpiTile('users', t('My branch base'), fmt(pg.base || 0), null, null,
               (d.branches || []).length ? esc((d.branches || []).join(', ')) : t('no branch assigned to me yet'));
      }
      /* HIS DASHBOARD IS HIS DAY. Nothing else belongs on it: no office totals,
       * no team feed, no month-long tables. Just his own counters and what he
       * has done since this morning. The monthly weighted score and the
       * high-earner value he built sit on the Team tab, one tap away, under
       * "where you stand". */
      /* IDLE ALERT - the first thing he sees, in red, when a working day has
       * gone by without a single KPI. Counted in HIS working days, so a day off
       * never triggers it. */
      var idle = live.idle || {};
      var idlePanel = '';
      if (idle.alert) {
        var howLong = idle.never
          ? t('You have not recorded a single KPI yet.')
          : t('Your last KPI was') + ' <b>' + esc(idle.lastAt) + '</b> - ' +
            t('that is') + ' <b>' + fmt(idle.hours) + ' ' + t('hours ago') + '</b>' +
            (idle.missedWorkingDays > 1 ? ' (' + idle.missedWorkingDays + ' ' + t('working days with nothing') + ')' : '');
        idlePanel =
          '<div class="panel idle-alert"><div class="row" style="align-items:flex-start">' +
          '<span class="idle-ic">' + svg('alert') + '</span>' +
          '<div style="flex:1">' +
          '<b style="font-size:15px">' + t('NO KPI RECORDED IN OVER 24 HOURS') + '</b>' +
          '<div class="note" style="margin-top:4px">' + howLong + '</div>' +
          '<div class="note">' + t('Your OM sees this too. Serve an agent, tick a visit or wake a dormant one today.') + '</div>' +
          '<div class="row" style="margin-top:8px">' +
          '<button class="btn mini" data-action="tab" data-tab="mybase">' + t('Open My Agent Base') + '</button>' +
          '<button class="ghost mini" data-action="tab" data-tab="agents">' + t('Open agent list') + '</button>' +
          '</div></div></div></div>';
      }

      /* HIS WEIGHTED SCORE AGAINST THE MONTHLY TARGET, TWICE.
       * Left: what he has claimed. Right: what survives if every flag against
       * him is upheld. The gap between the two is the exact cost of his flags,
       * which is what makes him go and settle them. */
      var scorePanel = '';
      if (d.performance) {
        /*
         * WHAT THE TWO NUMBERS ARE - and they are not what they used to be.
         *
         * v1.72.0 made the headline score the HONEST one (flagged claims do not
         * count) and renamed the second to performanceIfCleared. This panel was
         * never updated: it still read performanceClean, which the server had
         * stopped sending, so it fell back to the same object and showed the
         * same number twice with a permanent 0% between them. A panel whose
         * whole job is to compare two figures had been comparing one figure
         * with itself.
         *
         * The gap is now what he would GAIN by answering his flags, not what
         * they cost him - because they have already been taken off.
         */
        var withF = d.performance, clean = d.performanceIfCleared || d.performance;
        var gap = (withF.score != null && clean.score != null) ? (clean.score - withF.score) : 0;
        var nFlags = d.flagCount || 0;
        scorePanel =
          '<div class="panel"><h2>' + svg('percent') + t('My score') + '</h2>' +
          '<div class="grid cards" style="margin-bottom:10px">' +
          card('percent', t('This month'), (withF.score == null ? '-' : withF.score + '%'),
               nFlags ? t('flagged claims already taken off') : t('nothing is being questioned')) +
          card(nFlags ? 'alert' : 'check', t('If my flags were cleared'), (clean.score == null ? '-' : clean.score + '%'),
               nFlags ? (fmt(nFlags) + ' ' + t('flags are holding this back')) : t('no flags against me')) +
          '</div>' +
          (nFlags
            ? '<div class="sec">' +
              '<div class="row" style="align-items:center;gap:8px;flex-wrap:wrap">' +
              '<span class="pill ' + (gap >= 10 ? 'ok' : 'gold') + '">+' + (gap > 0 ? gap : 0) + '%</span>' +
              '<b>' + t('more if the OM clears your flags') + '</b></div>' +
              '<div class="note" style="margin:6px 0 8px">' + t('The OM reviews every flagged claim.') + '</div>' +
              '<button class="ghost mini" data-action="tab" data-tab="performance" data-sub="flags">' + t('See my flags') + '</button></div>'
            : '<div class="note">' + t('Clean month - nothing is being questioned. Both numbers are the same.') + '</div>') +
          '<div style="margin-top:10px">' + perfBars(withF.kpis) + '</div>' +
          '</div>';
      }

      /* WHERE HE STANDS ON HIS BASE. The base is the raw material of every KPI
       * he will ever score, so he is shown its size against everyone else's and
       * how much of it he has actually covered. Growing the base is the point. */
      var standPanel = '';
      var sd = d.standing;
      if (sd && sd.peers > 1) {
        var covPct = sd.coverage == null ? 0 : sd.coverage;
        var behind = sd.biggestBase != null ? (sd.biggestBase - sd.base) : null;
        standPanel =
          '<div class="panel"><h2>' + svg('users') + t('Where I stand') + '</h2>' +
          '<div class="grid cards" style="margin-bottom:10px">' +
          card('users', t('My agent base'), fmt(sd.base),
               '#' + sd.baseRank + ' ' + t('of') + ' ' + sd.peers + ' ' + t('by base size')) +
          card('check', t('Covered so far'), covPct + '%',
               fmt(sd.served) + ' / ' + fmt(sd.base) + ' · #' + sd.coverageRank + ' ' + t('by coverage')) +
          '</div>' +
          '<div class="tg-row"><span class="tg-name">' + t('My coverage') + '</span>' +
          '<div class="bar" style="flex:1"><i class="' + (covPct < 50 ? 'red' : covPct >= 80 ? 'green' : '') + '" style="width:' + Math.max(0, Math.min(100, covPct)) + '%"></i></div>' +
          '<span class="tg-pct">' + covPct + '%</span></div>' +
          weightedBoard(wrk) +
          '<div class="note" style="margin-top:8px">' +
          (behind != null && behind > 0
            ? t('The biggest base in the office holds') + ' <b>' + fmt(sd.biggestBase) + '</b> ' + t('agents') + ' &mdash; ' +
              t('you are') + ' <b>' + fmt(behind) + '</b> ' + t('short of it. Every new agent you recruit or take over grows what you can score from.')
            : t('You hold the biggest base in the office. Keep it covered and keep it growing.')) +
          '</div></div>';
      }

      /* HIGH EARNERS HE SERVED - the money view of his effort: not just how
       * many agents, but how valuable they were. */
      var B = live.bands || {};
      function bandCells(sp) {
        var b = B[sp] || {};
        return ['A', 'B', 'C', 'D', 'E'].map(function (k) {
          return '<td>' + ((b[k] || 0) ? '<b>' + b[k] + '</b>' : '<span class="note">0</span>') + '</td>';
        }).join('') + '<td class="note">' + (b.F || 0) + '</td><td><b>' + (b.highTotal || 0) + '</b></td>';
      }
      var heScorePanel =
        '<div class="panel"><h2>' + svg('dollar') + t('High earners I served') + '</h2>' +
        '<p class="note">' + t('How valuable your serving was - by high-earner list.') + '</p>' +
        '<div class="tablewrap"><table><thead><tr><th></th>' +
        ['A', 'B', 'C', 'D', 'E'].map(function (k) { return '<th>' + t('LIST') + ' ' + k + '</th>'; }).join('') +
        '<th>' + t('LIST') + ' F</th><th>' + t('High total') + '</th></tr></thead><tbody>' +
        '<tr><td><b>' + t('Today') + '</b></td>' + bandCells('day') + '</tr>' +
        '<tr><td><b>' + t('This week') + '</b></td>' + bandCells('week') + '</tr>' +
        '<tr><td><b>' + t('This month') + '</b></td>' + bandCells('month') + '</tr>' +
        '</tbody></table></div></div>';

      /*
       * THE WHOLE TEAM'S DAY, read-only. He watches it; the export stays with
       * management.
       *
       * It is a SECTION of Today now, not a panel of its own. His day and the
       * team's day are the same question asked twice, and two panels an inch
       * apart both headed with today's date is how a screen stops being read.
       */
      var teamBoard =
        '<div class="sec">' +
        '<div class="row" style="align-items:center;margin-bottom:6px">' +
        '<h2 style="margin:0">' + svg('zap') + t('Live work today - whole team') + '</h2>' +
        '<span class="pill dim">' + t('view only') + '</span><div class="spacer"></div>' +
        '<div class="field"><label>' + t('From day') + '</label><input id="liveDate" type="date" value="' + isoToday() + '" max="' + isoToday() + '"></div>' +
        '<div class="field"><label>' + t('To day') + '</label><input id="liveDateTo" type="date" value="' + isoToday() + '" max="' + isoToday() + '"></div>' +
        '<div class="field"><label>' + t('From (EAT)') + '</label><input id="liveFrom" type="time" value="00:00"></div>' +
        '<div class="field"><label>' + t('To (EAT)') + '</label><input id="liveTo" type="time" value="23:59"></div>' +
        '<button class="ghost mini" data-action="liveWinAll">' + t('All day') + '</button>' +
        '<button class="ghost mini" data-action="liveWinMorning" title="06:00-12:00">' + t('Morning') + '</button>' +
        '<button class="ghost mini" data-action="liveWinAfternoon" title="12:00-17:00">' + t('Afternoon') + '</button>' +
        '<button class="ghost mini" data-action="liveWinEvening" title="17:00-23:59">' + t('Evening') + '</button>' +
        '<button class="ghost" data-action="liveLoad">' + svg('rotate') + ' ' + t('Refresh') + '</button></div>' +
        '<p class="note">' + t('What everyone ticked inside the chosen time window (EAT). You can watch it, not download it.') + '</p>' +
        '<div id="liveBox"></div></div>';

      /*
       * HIS SCORE AND ITS TREND ARE ONE QUESTION, SO THEY ARE ONE PANEL.
       * Two panels showing the same number under different headings is how a
       * dashboard grows to eleven blocks and stops being read at all.
       */
      if (scorePanel) {
        scorePanel = scorePanel.replace(/<\/div>$/,
          '<div class="sec"><h3>' + t('My last three months') + '</h3>' +
          '<div id="myScoreHist"></div></div></div>');
      } else {
        scorePanel = '<div class="panel"><h2>' + svg('percent') + t('My score') + '</h2>' +
          '<p class="note">' + t('No targets have been set for you this month yet.') + '</p>' +
          '<div id="myScoreHist"></div></div>';
      }
      v.innerHTML =
        noticeHtml() + branchShareHtml() + greetingLine() + '<h1 class="page-title">' + t('My Dashboard') + '</h1>' +
        '<p class="page-sub">' + esc(monthWords(d.month)) + ' &middot; ' + t('your own performance only') + '</p>' +
        idlePanel +
        /* v1.93: his score first, on the one dark card - then his branch */
        (d.performance && !sum ? scoreHero(d.performance, d.month) : '') +
        '<div class="grid cards dash-tiles bdo-tiles">' + cards + '</div>' +
        '<div id="raceBox"></div>' +
        scorePanel +
        standPanel +
        heScorePanel +
        /* one Today: his half, then the team's, inside the same panel */
        livePanel.replace(/<\/div>$/, teamBoard + '</div>');
      liveTodayLoad();
      scoreHistoryLoad('myScoreHist', '');
      accelRaceLoad();
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }


  /* ---------------- Flags, a field user's own page ----------------
   * The same panel that used to sit on his dashboard, now a tab of its own with
   * a red nav badge while any flag is unanswered. */
  function viewMyFlags(v) {
    api('my_flags').then(function (myfl) {
      state.pendingFlags = myfl.pending || 0;
      paintBadges();
      var KLF = { served: 'Served', visit: 'Visit', apk: 'APK', active: 'Activeness' };
      var flRows = myfl.rows || [];
      var head = '<h1 class="page-title">' + t('Flags against me') + '</h1>' +
        '<p class="page-sub">' + esc(myfl.month || '') + ' &middot; ' +
        t('The performance file did not back these claims. The OM reviews each one.') + '</p>';

      if (!flRows.length) {
        v.innerHTML = head + '<div class="panel"><div class="row" style="align-items:center">' +
          '<span class="pill ok">' + t('No flags this month') + '</span>' +
          '<span class="note">' + t('Every claim you made matches the performance file. Keep it up!') + '</span></div></div>';
        return;
      }

      var perKpi = { served: 0, visit: 0, apk: 0, active: 0 };
      flRows.forEach(function (f) { if (perKpi[f.kpi] !== undefined) perKpi[f.kpi]++; });
      /* an empty KPI tab still opens - "0 flags on APK" is the answer he wants,
       * not a silent bounce back to All */
      var active = state._myFlagKpi || 'all';
      if (active !== 'all' && perKpi[active] === undefined) active = 'all';
      state._myFlagKpi = active;

      var tabs = [{ k: 'all', label: t('All KPI'), n: flRows.length }].concat(
        ['served', 'visit', 'apk', 'active'].map(function (k) { return { k: k, label: t(KLF[k]), n: perKpi[k] }; })
      ).map(function (x) {
        return '<button class="ghost mini' + (x.k === active ? ' on' : '') + '" data-action="myFlagTab" data-kpi="' + x.k + '">' +
          esc(x.label) + ' <span class="pill ' + (x.n ? 'bad' : 'dim') + '">' + x.n + '</span></button>';
      }).join(' ');

      var shown = active === 'all' ? flRows : flRows.filter(function (f) { return f.kpi === active; });
      var body = shown.map(function (f) {
        var ans = f.bdo_response === 'CONFIRMED'
            ? '<span class="pill gold">' + t('I confirm') + '</span>' + (f.bdo_note ? '<div class="note">' + esc(f.bdo_note) + '</div>' : '')
          : f.bdo_response === 'DISPUTED'
            ? '<span class="pill ok">' + t('I dispute') + '</span><div class="note">' + esc(f.bdo_note) + '</div>'
            : '<span class="pill dim">' + t('With the OM') + '</span>';
        return '<tr><td>' + esc(t(KLF[f.kpi] || f.kpi)) + '</td>' +
          '<td class="c-name">' + esc(f.agent || '') + '<div class="note">' + esc(f.acc || '') + '</div></td>' +
          '<td class="note">' + esc(f.detail || '') + '</td>' +
          '<td class="note">' + esc(kpiWhen(f)) + '</td><td>' + ans + '</td></tr>';
      }).join('') || '<tr><td colspan="5" class="note">' + t('No flags on this KPI.') + '</td></tr>';

      v.innerHTML = head +
        '<div class="panel" style="border-color:' + (myfl.pending ? 'var(--bad)' : 'var(--line)') + '">' +
        '<h2>' + svg('alert') + t('Flags against me') +
        ' <span class="pill ' + (flRows.length ? 'bad' : 'dim') + '">' + flRows.length + ' ' + t('total') + '</span>' +
        '</h2>' +
        '<div class="row tabrow" style="margin-bottom:8px">' + tabs + '</div>' +
        '<div class="tablewrap"><table><thead><tr><th>KPI</th><th>' + t('Agent') + '</th><th>' + t('Detail') + '</th><th>' + t('When I did it') + '</th><th>' + t('Status') + '</th></tr></thead><tbody>' +
        body + '</tbody></table></div></div>';
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  /* OM dashboard alert: unmatched claims waiting for his decision, broken down
   * by KPI so he sees at a glance whether it is serving, visits, APK or
   * activeness that is drifting from the file. */
  function flagAlertLoad() {
    var box = elById('flagAlert'); if (!box) return;
    api('flags_get').then(function (d) {
      var f = d.flags || [];
      if (!f.length) {
        box.innerHTML = '<div class="panel"><div class="row" style="align-items:center">' +
          '<span class="pill ok">' + t('No flags this month') + '</span>' +
          '<span class="note">' + t('Every BDO claim matches the performance file.') + '</span></div></div>';
        return;
      }
      var KL = { served: 'Served', visit: 'Visit', apk: 'APK', active: 'Activeness' };
      var byKpi = {}, answered = 0;
      f.forEach(function (r) {
        byKpi[r.kpi] = (byKpi[r.kpi] || 0) + 1;
        if (r.bdo_response) answered++;
      });
      var chips = Object.keys(byKpi).map(function (k) {
        return '<span class="pill bad">' + (KL[k] || k) + ' <b>' + byKpi[k] + '</b></span>';
      }).join(' ');
      box.innerHTML =
        '<div class="panel" style="border-color:var(--bad)"><div class="row" style="align-items:center;margin-bottom:6px">' +
        '<h2 style="margin:0">' + svg('alert') + t('Flags need your decision') + '</h2>' +
        '<span class="pill bad">' + f.length + '</span>' +
        (answered ? '<span class="pill gold">' + answered + ' ' + t('answered by BDOs') + '</span>' : '') +
        '<div class="spacer"></div>' +
        '<button class="btn" data-action="tab" data-tab="performance" data-sub="flags">' + t('Open Flags') + '</button></div>' +
        '<div class="row">' + chips + '</div></div>';
    }).catch(function () { box.innerHTML = ''; });
  }
  /* ---------------- LIVE WORK OF THE DAY (management) ----------------
   * Every KPI a BDO ticked today with the exact time - "Calvin served X at
   * 09:42". Refreshes on demand and downloads to Excel. */
  function liveTodayLoad() {
    var box = elById('liveBox'); if (!box) return;
    var date = (elById('liveDate') && elById('liveDate').value) || isoToday();
    var dTo = (elById('liveDateTo') && elById('liveDateTo').value) || date;
    var from = (elById('liveFrom') && elById('liveFrom').value) || '00:00';
    var to = (elById('liveTo') && elById('liveTo').value) || '23:59';
    box.innerHTML = '<div class="skel skel-line"></div><div class="skel skel-line"></div>';
    api('live_today', { qs: '&date=' + date + '&dateFrom=' + date + '&dateTo=' + dTo + '&from=' + from + '&to=' + to }).then(function (d) {
      state._live = d;
      var KL = { served: 'Served', visit: 'Visit', apk: 'APK', active: 'Activeness' };
      var cards = card('check', t('Served'), fmt(d.perKpi.served)) +
        card('target', t('Visits'), fmt(d.perKpi.visit)) +
        card('rotate', 'APK', fmt(d.perKpi.apk)) +
        card('zap', t('Activeness'), fmt(d.perKpi.active));
      var byBdo = (d.perBdo || []).map(function (b) {
        return '<tr><td>' + esc(b.name) + '</td><td>' + fmt(b.served) + '</td><td>' + fmt(b.visit) + '</td>' +
          '<td>' + fmt(b.apk) + '</td><td>' + fmt(b.active) + '</td><td><b>' + fmt(b.total) + '</b></td></tr>';
      }).join('') || '<tr><td colspan="6" class="note">' + t('No live work yet today.') + '</td></tr>';
      var feed = (d.marks || []).slice(0, 200).map(function (m) {
        var pill = m.kpi === 'served' ? 'ok' : m.kpi === 'active' ? 'gold' : 'fire';
        return '<tr><td><b>' + esc(m.time) + '</b></td><td>' + esc(m.bdoName) + '</td>' +
          '<td class="c-name">' + esc(m.agent) + '<div class="note">' + esc(m.acc) + '</div></td>' +
          '<td>' + esc(m.branch || '-') + '</td><td>' + esc(m.station || '-') + '</td>' +
          '<td><span class="pill ' + pill + '">' + (KL[m.kpi] || m.kpi) + '</span>' +
          (m.hasProof ? ' <span class="pill dim">' + t('proof') + '</span>' : '') + '</td></tr>';
      }).join('') || '<tr><td colspan="6" class="note">' + t('Nothing ticked yet today.') + '</td></tr>';
      var extras = '';
      if ((d.recruits || []).length) {
        extras += '<h3 style="font-size:13px;margin:14px 0 6px">' + t('New agent forms today') + ' (' + d.recruits.length + ')</h3>' +
          '<div class="tablewrap"><table><thead><tr><th>Time</th><th>BDO</th><th>Agent</th><th>Branch</th><th>Champion</th></tr></thead><tbody>' +
          d.recruits.map(function (r) {
            return '<tr><td><b>' + esc(r.time) + '</b></td><td>' + esc(r.bdoName) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.branch) + '</td><td>' + esc(r.champion) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
      if ((d.wontReturn || []).length) {
        extras += '<h3 style="font-size:13px;margin:14px 0 6px">' + t('Confirmed won\'t return today') + ' (' + d.wontReturn.length + ')</h3>' +
          '<div class="tablewrap"><table><thead><tr><th>Time</th><th>BDO</th><th>Agent</th><th>Note</th></tr></thead><tbody>' +
          d.wontReturn.map(function (r) {
            return '<tr><td><b>' + esc(r.time) + '</b></td><td>' + esc(r.bdoName) + '</td><td>' + esc(r.agent) + '</td><td class="note">' + esc(r.note || '') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
      var winTag = '<span class="pill dim">' + esc(d.from || '00:00') + ' &ndash; ' + esc(d.to || '23:59') + ' EAT</span>';
      var dayTag = (d.dateFrom && d.dateTo && d.dateFrom !== d.dateTo)
        ? '<span class="pill fire">' + esc(d.dateFrom) + ' &rarr; ' + esc(d.dateTo) + '</span>'
        : '<span class="pill fire">' + esc(d.date) + '</span>';
      /* how much VALUE was served in this window, by high-earner list */
      var bs = d.bandServed || {};
      var bandRow = ['A', 'B', 'C', 'D', 'E'].map(function (k) {
        return '<span class="pill ' + ((k === 'A' || k === 'B') ? 'fire' : (k === 'E' ? 'ok' : 'gold')) + '">' +
          t('LIST') + ' ' + k + ' <b>' + (bs[k] || 0) + '</b></span>';
      }).join(' ') + ' <span class="pill dim">' + t('LIST') + ' F <b>' + (bs.F || 0) + '</b></span>';
      box.innerHTML =
        '<div class="row" style="margin-bottom:8px"><span class="note">' + t('Showing') + ' ' + dayTag + ' ' + winTag + '</span></div>' +
        '<div class="row" style="margin-bottom:10px">' + bandRow + '</div>' +
        '<div class="grid cards" style="margin-bottom:12px">' + cards + '</div>' +
        '<div class="tablewrap"><table><thead><tr><th>BDO</th><th>Served</th><th>Visit</th><th>APK</th><th>Active</th><th>Total</th></tr></thead><tbody>' + byBdo + '</tbody></table></div>' +
        '<h3 style="font-size:13px;margin:14px 0 6px">' + t('Every tick, newest first') + ' (' + (d.marks || []).length + ') ' + winTag + '</h3>' +
        '<div class="tablewrap tall"><table><thead><tr><th>Time</th><th>BDO</th><th>Agent</th><th>Branch</th><th>Station</th><th>KPI</th></tr></thead><tbody>' + feed + '</tbody></table></div>' +
        extras;
    }).catch(function (e) { box.innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
  }
  function liveDownload() {
    /* BDOs watch the live board but never carry it out of the app. */
    if (!isManager()) { toast(t('Only management can download the live board'), 'warn'); return; }
    var d = state._live;
    if (!d || !(d.marks || []).length) { toast(t('Nothing to download for this day'), 'warn'); return; }
    var KL = { served: 'Served', visit: 'Visit', apk: 'APK', active: 'Activeness' };
    var rows = d.marks.map(function (m) {
      return { 'Date': m.date || d.date, 'Time': m.time, 'BDO': m.bdoName, 'Username': m.bdo,
               'KPI': KL[m.kpi] || m.kpi, 'High-earner list': m.band || 'F',
               'Agent': m.agent, 'Acc': m.acc, 'Branch': m.branch, 'SA Station': m.station,
               'Location': m.physical_location, 'Proof': m.hasProof ? 'YES' : '' };
    });
    var when = (d.dateFrom && d.dateTo && d.dateFrom !== d.dateTo) ? d.dateFrom + ' to ' + d.dateTo : (d.date || '');
    var sheets = [xlAuto('Live work', rows, { title: 'THE DAY AS IT HAPPENED', sub: when })];
    if ((d.perBdo || []).length) {
      sheets.push(xlAuto('Per BDO', d.perBdo.map(function (b) {
        return { 'BDO': b.name, 'Served': b.served, 'Visit': b.visit, 'APK': b.apk, 'Activeness': b.active, 'Total': b.total };
      }), { title: 'EACH OFFICER\'S TICKS', sub: when }));
    }
    if ((d.recruits || []).length) {
      sheets.push(xlAuto('New agent forms', d.recruits.map(function (r) {
        return { 'Time': r.time, 'BDO': r.bdoName, 'Agent': r.name, 'Branch': r.branch, 'Bank champion': r.champion, 'Stage': r.stage };
      }), { title: 'NEW AGENT FORMS', sub: when }));
    }
    var winTag = (d.from || '0000').replace(':', '') + '-' + (d.to || '2359').replace(':', '');
    var span = (d.dateFrom && d.dateTo && d.dateFrom !== d.dateTo) ? d.dateFrom + '_to_' + d.dateTo : d.date;
    xlSave('live_work_' + span + '_' + winTag, sheets);
    toast(rows.length + ' ' + t('ticks exported'), 'ok');
  }
  /*
   * THE OFFICE NOTICE.
   *
   * One banner, at the top of the board, saying what the OM wants everybody to
   * know - most often that a man has been caught sending false receipts. It
   * carries who posted it and when, because a warning nobody can trace back to
   * a person is a rumour, and it stays up until he takes it down.
   */
  function noticeHtml() {
    var n = state.notice;
    if (!n || !n.text) return '<div id="officeNotice"></div>';
    return '<div id="officeNotice"><div class="panel" style="border-color:var(--bad);background:rgba(255,107,94,.08)">' +
      '<div class="row" style="align-items:flex-start;gap:10px">' +
      '<span class="tg-ic">' + svg('alert') + '</span>' +
      '<div style="flex:1"><b>' + esc(n.text) + '</b>' +
      '<div class="note">' + t('Posted by') + ' ' + esc(n.by || '') + ' &middot; ' + esc(n.at || '') + '</div></div>' +
      (isManager() ? '<button class="ghost mini" data-action="noticeClear">' + t('Take it down') + '</button>' : '') +
      '</div></div></div>';
  }
  function paintNotice() {
    var el = elById('officeNotice');
    if (!el) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = noticeHtml();
    el.parentNode.replaceChild(tmp.firstChild, el);
  }
  /*
   * A rejected receipt takes the credit with it - the month is left exactly as
   * it would have been had the claim never been made. The photo is kept: it is
   * the evidence the ruling rests on, and a ruling whose evidence was thrown
   * away cannot be reviewed.
   */
  function proofVerdict(id, kpi, verdict) {
    var note = elById('pvNote') ? String(elById('pvNote').value).trim() : '';
    if (verdict === 'fake' && !note) { toast(t('Say what is wrong with it - the officer is owed a reason'), 'warn'); return; }
    if (verdict === 'fake' && !window.confirm(t('Reject this receipt and take the credit back?'))) return;
    api('proof_verdict', { body: { agentId: id, kpi: kpi, verdict: verdict, note: note,
                                   month: state.month || state.openMonth || curMonth() } })
      .then(function (r) {
        closeModal();
        if (verdict === 'fake') {
          toast(t('Rejected - the credit is off') + ' (' + esc(r.bdo) + ')', 'ok');
          /* Naming a man to the whole office is a separate, deliberate act -
           * one bad photo may be a bad photo. The OM decides, here, now. */
          if (window.confirm(t('Tell the whole office about this?'))) noticeCompose();
        } else { toast(t('Receipt confirmed'), 'ok'); }
        renderTab();
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }

  function noticeCompose() {
    openModal('<h2>' + svg('alert') + ' ' + t('Tell the whole office') + '</h2>' +
      '<p class="note">' + t('This sits at the top of every dashboard until you take it down. Naming a man here is a heavy thing - say what happened plainly.') + '</p>' +
      '<textarea id="noticeText" rows="3" style="width:100%" maxlength="300" placeholder="' +
      t('e.g. Receipts sent by X on 8 September were false. Every receipt is now being checked.') + '">' +
      esc((state.notice && state.notice.text) || '') + '</textarea>' +
      '<div class="row" style="justify-content:space-between;margin-top:12px">' +
      '<button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="btn" data-action="noticeSave">' + t('Post it') + '</button></div>');
  }
  function noticeSave() {
    var txt = elById('noticeText') ? elById('noticeText').value : '';
    api('notice_save', { body: { text: txt } })
      .then(function (r) { state.notice = r.notice; closeModal(); paintNotice(); toast(t('Notice posted'), 'ok'); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function noticeClear() {
    if (!window.confirm(t('Take the notice down?'))) return;
    api('notice_save', { body: { text: '' } })
      .then(function () { state.notice = null; paintNotice(); toast(t('Notice taken down'), 'ok'); })
      .catch(function (e) { toast(e.message, 'err'); });
  }

  function viewDashboard(v) {
    /* A FIELD USER ALWAYS GETS HIS OWN DASHBOARD - by role, never by which
     * permission boxes happen to be ticked. Ticking "Dashboard: View" for the
     * BDO role used to hand him the entire office board: total agents, office
     * withdraw volume, the whole team's live feed and its download button. He
     * sees his own day here; the team board lives on the Team tab, read-only. */
    if (isFieldUser() || !can('dashboard', 'v')) { personalDashboard(v); return; }
    var m = state.month || '';
    var qs = (m ? '&month=' + m : '') + (state._dashStation ? '&station=' + encodeURIComponent(state._dashStation) : '');
    Promise.all([
      api('dashboard', { qs: qs }),
      /* Real Performance was a separate tab asking the same question of the
       * same month. It is section two of this page now - never merged into one
       * figure, because the file result and the file-plus-field result mean
       * different things and the commission is settled on the first. */
      api('combined_performance', { qs: '&month=' + (m || curMonth()) +
          '&station=' + encodeURIComponent(state._dashStation || '') }).catch(function () { return null; })
    ]).then(function (rr) {
      var d = rr[0], cb = rr[1];
      state.month = d.month;
      var att = d.attainment;
      /* a chosen SA station swaps the CARD numbers to that station's share
       * (incl. its own withdraw sum); target attainment stays office-wide */
      var ss = d.stationStats;
      function cardVal(k) { return ss ? (ss[k] || 0) : ((att[k] && att[k].actual) || 0); }
      var stTag = ss ? ' - ' + esc(d.station) : '';
      var visible = (d.visibleKpis || '').split(',');
      /* A KPI switched off for this month is absent from the attainment
       * altogether, so a card for it must not be built - it is not a KPI
       * reading zero, it is a KPI that did not exist this month. */
      function shown(k) { return visible.indexOf(k) >= 0 && !!att[k]; }
      var defs = OFFICE_DEFS.filter(function (def) { return shown(def.key) && att[def.key]; });
      /* KPIs the OM set up for this month arrive in the attainment carrying
       * their own label, so they read on the board exactly like the rest. A
       * KPI he switched off is simply not there. */
      Object.keys(att).forEach(function (k) {
        if (att[k] && att[k].custom) defs.push({ key: k, label: att[k].label || k, icon: 'chart' });
      });

      /*
       * THE TILES (v1.93): the office result, first. The orange card is the
       * number the commission is settled on; every other tile carries its
       * progress against the office target, so the screen answers "how far"
       * before anyone scrolls. The combined file-plus-field table below keeps
       * the detail.
       */
      function attOf(k) { return att[k] || {}; }
      function wsub(k, extra) {
        var a0 = attOf(k);
        var bits = [];
        if (a0.target > 0) bits.push(t('of') + ' ' + fmt(a0.target) + ' ' + t('target'));
        if (a0.weight > 0) bits.push(t('weight') + ' ' + a0.weight + '%');
        if (extra) bits.push(extra);
        return bits.join(' &middot; ');
      }
      var tiles = achievementHero(d.achievement, d.weighted);
      /*
       * WHICH FILE THE SERVES CAME FROM (v2.8). The office result is the two
       * performance files put together - the week's paperwork and the bank's
       * own daily file - so the card says the bank's share out loud rather than
       * leaving the OM to wonder which file the number is from.
       */
      var bankShare = (d.servedBank || 0)
        ? fmt(d.servedBank) + ' ' + t('of them from the bank\'s own file')
        : '';
      if (shown('serving')) tiles += kpiTile('users', t('Served') + stTag, fmt(cardVal('serving')), null, null, wsub('serving', bankShare), attOf('serving').pct);
      if (shown('float')) tiles += kpiTile('dollar', t('Float served') + stTag, fmt(cardVal('float')), null, null, wsub('float', 'TZS'), attOf('float').pct);
      if (shown('visits')) tiles += kpiTile('target', t('Visits') + stTag, fmt(cardVal('visits')), null, null, wsub('visits'), attOf('visits').pct);
      if (shown('activeness')) tiles += kpiTile('zap', t('Net active') + stTag,
        fmt(ss ? (ss.net_active || 0) : attOf('activeness').actual), null, null,
        wsub('activeness', t('woken') + ' ' + fmt(ss ? ss.waked : d.waked) + ', ' + t('lost') + ' ' + fmt(ss ? ss.lost : d.lost)),
        attOf('activeness').pct);
      if (shown('accel')) tiles += kpiTile('zap', t('Txn acceleration') + stTag, fmt(cardVal('accel')), null, null,
        wsub('accel', t('agents at their withdraw target')), attOf('accel').pct);
      if (shown('apk')) tiles += kpiTile('rotate', 'APK ' + esc(d.apkRequired) + '+' + stTag, fmt(cardVal('apk')), null, null, wsub('apk'), attOf('apk').pct);
      Object.keys(att).forEach(function (k) {
        if (att[k] && att[k].custom) tiles += kpiTile('chart', att[k].label + stTag, fmt(att[k].actual), null, null, wsub(k), att[k].pct);
      });
      tiles += kpiTile('users', t('Total agents') + stTag, fmt(d.totalAgents), null, null, '');

      v.innerHTML =
        noticeHtml() + greetingLine() + '<h1 class="page-title">' + t('Dashboard') + '</h1><p class="page-sub">' + t('Performance for') + ' ' + esc(monthWords(d.month)) +
        (d.status ? ' &middot; <span class="pill ' + (d.status === 'OPEN' ? 'gold' : d.status === 'AWAITING' ? 'fire' : 'dim') + '">' + d.status + '</span>' : '') +
        /* WHAT THIS MONTH'S FIGURES ARE BUILT FROM, named file by file. A month
         * whose only upload is the bank's daily file is NOT a month with
         * nothing in it, and must not read as one. */
        (d.fromUpload
          ? ' &middot; ' + t('main KPIs from the uploaded performance file') +
            (d.crdbDays ? ' ' + t('and the bank\'s daily file') + (d.crdbLastText ? ' ' + t('to') + ' ' + esc(d.crdbLastText) : '') : '')
          : d.crdbDays
            ? ' &middot; ' + t('main KPIs from the bank\'s daily file') + (d.crdbLastText ? ' ' + t('to') + ' ' + esc(d.crdbLastText) : '') +
              ' &middot; <span class="pill dim">' + t('no performance file uploaded yet') + '</span>'
            : ' &middot; <span class="pill dim">' + t('no performance file uploaded yet') + '</span>') + '</p>' +
        /* the controls for everything below, not a panel of their own */
        '<div class="toolbar"><div class="field"><label>Month</label><input id="dashMonth" type="month" value="' + esc(d.month) + '"></div>' +
        '<div class="field"><label>SA Station</label><select data-change="dashStation">' +
        '<option value="">All stations</option>' +
        (d.stations || []).map(function (s) { return '<option value="' + esc(s) + '"' + (d.station === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') +
        '</select></div>' +
        '<button class="btn" data-action="dashLoad">Load</button>' +
        (d.station
          ? '<span class="note">' + t('Everything below reads') + ' <b>' + esc(d.station) + '</b> ' + t('only') +
            (d.targetsFrom === 'office-fallback'
              ? ' &middot; <span class="pill gold">' + t('using office-wide targets') + '</span> ' +
                '<button class="ghost tiny" data-action="tab" data-tab="performance" data-sub="targets">' + t('Set targets for') + ' ' + esc(d.station) + '</button>'
              : d.targetsFrom === 'none'
                ? ' &middot; <span class="pill dim">' + t('no targets set') + '</span>'
                : '') + '</span>'
          : '<span class="note">' + t('All stations combined') + '</span>') +
        '</div>' +
        /* NO TARGET, NO SCORE - and say which it is.
         * A weighted average has no meaning without a denominator, so with no
         * target typed the whole screen reads blank however hard the team is
         * working. That looked exactly like the app had stopped counting. Now
         * it says what is actually missing, and offers the way to fix it. */
        (d.targetsFrom === 'none'
          ? '<div class="panel" style="border-color:var(--bad)"><div class="row" style="align-items:flex-start">' +
            '<span class="idle-ic">' + svg('alert') + '</span><div style="flex:1">' +
            '<b>' + t('No targets set for') + ' ' + esc(d.month || '') + '</b>' +
            '<div class="note" style="margin-top:4px">' +
            t('The team\'s work IS being recorded - every serve, visit and wake is counted. But a weighted average needs a target to measure against, so it cannot be worked out until you set one.') +
            '</div><div class="row" style="margin-top:8px">' +
            '<button class="btn mini" data-action="tab" data-tab="performance" data-sub="targets">' + t('Set this month\'s targets') + '</button>' +
            '</div></div></div></div>'
          : '') +
        /* The calendar opened this month by itself. Anything it rolled past is
         * AWAITING its final performance file - say so loudly, because the
         * month's achievement and commission cannot be settled until it lands. */
        ((d.awaiting || []).length
          ? '<div class="panel" style="border-color:var(--fire2)"><div class="row" style="align-items:center">' +
            '<b>' + svg('upload') + ' ' + t('Waiting for the final performance file') + '</b>' +
            (d.awaiting).map(function (mm) { return ' <span class="pill fire">' + esc(mm) + '</span>'; }).join('') +
            '<span class="note">' + t('These months ended and the new one opened automatically. Upload their final file to settle the achievement and commission.') + '</span>' +
            '<div class="spacer"></div><button class="ghost mini" data-action="tab" data-tab="reports" data-sub="upload">' + t('Go to Weekly Upload') + '</button>' +
            '</div></div>'
          : '') +
        '<h2 class="sec-head">' + svg('upload') + ' ' + t('THE OFFICE RESULT - FROM THE PERFORMANCE FILES') + '</h2>' +
        '<p class="page-sub">' + t('The office result exactly as the uploaded files report it: the performance file, and every agent the bank\'s own daily file shows transacting. This is the number the commission is settled on.') +
        (d.servedUnlisted
          ? ' <span class="pill gold">' + fmt(d.servedUnlisted) + ' ' + t('agents the bank served are not in the agent list') + '</span>'
          : '') + '</p>' +
        '<div class="grid cards dash-tiles">' + tiles + '</div>' +
        '<div id="raceBox"></div>' +
        '<div id="flagAlert"></div>' +
        /* LIVE: what the team is doing today, with times */
        '<div class="panel"><div class="row" style="align-items:center;margin-bottom:6px">' +
        '<h2 style="margin:0">' + svg('zap') + t('Live work today') + '</h2>' +
        '<span class="pill fire">' + esc(d.month) + '</span><div class="spacer"></div>' +
        '<div class="field"><label>' + t('From day') + '</label><input id="liveDate" type="date" value="' + isoToday() + '" max="' + isoToday() + '"></div>' +
        '<div class="field"><label>' + t('To day') + '</label><input id="liveDateTo" type="date" value="' + isoToday() + '" max="' + isoToday() + '"></div>' +
        '<div class="field"><label>' + t('From (EAT)') + '</label><input id="liveFrom" type="time" value="00:00"></div>' +
        '<div class="field"><label>' + t('To (EAT)') + '</label><input id="liveTo" type="time" value="23:59"></div>' +
        '<button class="ghost mini" data-action="liveWinAll" title="' + esc(t('All day')) + '">' + t('All day') + '</button>' +
        '<button class="ghost mini" data-action="liveWinMorning" title="06:00-12:00">' + t('Morning') + '</button>' +
        '<button class="ghost mini" data-action="liveWinAfternoon" title="12:00-17:00">' + t('Afternoon') + '</button>' +
        '<button class="ghost mini" data-action="liveWinEvening" title="17:00-23:59">' + t('Evening') + '</button>' +
        '<button class="ghost" data-action="liveLoad">' + svg('rotate') + ' ' + t('Refresh') + '</button></div>' +
        '<p class="note">' + t('Every KPI your BDOs ticked inside the chosen time window (EAT).') + '</p>' +
        '<div id="liveBox"></div></div>' +
        (cb ? combinedSection(cb) : '');
      liveTodayLoad();
      flagAlertLoad();
      accelRaceLoad();
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  function dashSettingsSave() {
    var kpis = Array.prototype.map.call(document.querySelectorAll('.kpivis:checked'), function (c) { return c.value; });
    api('dashboard_settings_save', { body: { kpis: kpis, apkVersion: elById('apkReq').value.trim(), serveReceipt: elById('srvRec') ? elById('srvRec').value : '', wakeReceipt: elById('wakeRec') ? elById('wakeRec').value : '' } })
      .then(function () { toast(t('Rules saved'), 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /*
   * THE NEW-LOOK TILES (v1.93).
   *
   * kpiTile: a big number with its progress against a target - the bar and the
   * % chip are the attainment, so the tile answers "how far" as well as "how
   * many". With no target it is a plain number with a line under it.
   */
  /*
   * FILTERS FOLD AWAY ON A PHONE (v1.94). Nine filter boxes stood between a
   * BDO and the first agent on his list - the first card started below the
   * bottom of the screen. On a phone the search box stays, everything else
   * sits behind one button that says how many filters are on. A computer sees
   * them all, as before. The open/closed choice survives a re-render.
   */
  function fboxButton(active) {
    return '<button type="button" class="ghost fbox-btn" data-action="fboxToggle" aria-expanded="' +
      (state._fboxOpen ? 'true' : 'false') + '">' + t('Filters') +
      (active ? ' <span class="pill fire">' + active + '</span>' : '') + '</button>';
  }
  /* '2026-10' -> 'October 2026', for headings a person reads */
  function monthWords(ym) {
    var M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var m = /^(\d{4})-(\d{2})$/.exec(String(ym || ''));
    return m ? t(M[Number(m[2]) - 1]) + ' ' + m[1] : String(ym || '');
  }
  function pctBand(p) { return p == null ? '' : (p >= 80 ? 'good' : (p >= 50 ? 'mid' : 'low')); }
  function kpiTile(icon, title, value, done, total, sub, pctOverride) {
    var has = total != null && Number(total) > 0;
    var raw = pctOverride != null ? pctOverride : (has ? Math.round(Number(done || 0) / Number(total) * 100) : null);
    var w = raw == null ? 0 : Math.max(0, Math.min(100, raw));
    /* a long figure (float in TZS) gets the room it needs instead of overflowing */
    var wide = String(value).length > 10;
    return '<div class="card tile' + (wide ? ' wide' : '') + '"><div class="card-head"><span class="kpi-ic">' + svg(icon) + '</span><h3>' + esc(title) + '</h3>' +
      (raw != null ? '<span class="tile-pct ' + pctBand(raw) + '">' + raw + '%</span>' : '') + '</div>' +
      '<div class="kpi">' + esc(value) + '</div>' +
      (raw != null ? '<div class="tbar"><i style="width:' + w + '%"></i></div>' : '') +
      (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>';
  }
  /* the commission release ladder - the same table as release_for() */
  function releaseFor(a) { return a >= 90 ? 100 : a >= 80 ? 80 : a >= 70 ? 60 : a >= 60 ? 40 : a >= 50 ? 20 : 0; }
  /* THE ONE ORANGE CARD: the number the commission is settled on */
  function achievementHero(ach, weighted) {
    var steps = [50, 60, 70, 80, 90].map(function (x) { return '<i class="' + (ach != null && ach >= x ? 'on' : '') + '"></i>'; }).join('');
    var rel = ach == null ? null : releaseFor(ach);
    return '<div class="card hero-card"><div class="card-head"><span class="kpi-ic">' + svg('percent') + '</span><h3>' +
      t(weighted ? 'Office achievement' : 'Achievement') + '</h3></div>' +
      '<div class="kpi">' + (ach == null ? '-' : ach + '%') + '</div>' +
      '<div class="sub">' + (ach == null ? t('Set this month\'s targets first')
        : (weighted ? t('Weighted by the office monthly targets') : t('plain average - set weights')) + '. ' +
          (rel ? rel + '% ' + t('of the variable commission is released') : t('nothing released below 50%'))) + '</div>' +
      '<div class="rel-steps">' + steps + '</div>' +
      '<div class="rel-lab"><span>50</span><span>60</span><span>70</span><span>80</span><span>90%</span></div></div>';
  }
  /* A BDO'S SCORE, FIRST THING: a ring for the score and the three KPIs that
   * weigh most in it, on the one dark card of his dashboard */
  function scoreHero(p, month) {
    var sc = p && p.score != null ? p.score : null;
    var C = 2 * Math.PI * 42, off = sc == null ? C : C * (1 - Math.max(0, Math.min(100, sc)) / 100);
    var lab = {}; TARGET_DEFS.forEach(function (d0) { lab[d0.key] = d0.label; });
    var ks = Object.keys((p && p.kpis) || {}).filter(function (k) { return Number(p.kpis[k].weight) > 0; })
      .sort(function (a, b) { return Number(p.kpis[b].weight) - Number(p.kpis[a].weight); }).slice(0, 3);
    var rows = ks.map(function (k) {
      var q = p.kpis[k], v = q.pct == null ? null : q.pct;
      return '<div class="sh-row"><span>' + esc(t(lab[k] || k)) + '</span>' +
        '<span class="sh-bar"><i style="width:' + (v == null ? 0 : Math.max(0, Math.min(100, v))) + '%"></i></span>' +
        '<b>' + (v == null ? '-' : v + '%') + '</b></div>';
    }).join('');
    return '<div class="score-hero"><div class="sh-ring"><svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle class="sh-track" cx="50" cy="50" r="42"></circle>' +
      '<circle class="sh-val" cx="50" cy="50" r="42" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"></circle>' +
      '</svg><b>' + (sc == null ? '-' : sc + '%') + '</b></div>' +
      '<div class="sh-body"><h3>' + t('My score') + ' &middot; ' + esc(monthWords(month)) + '</h3>' +
      '<p>' + t('Weighted, flagged claims left out') + '</p>' + rows + '</div></div>';
  }
  function card(icon, title, value, sub) {
    return '<div class="card"><div class="card-head"><span class="kpi-ic">' + svg(icon) + '</span><h3>' + esc(title) + '</h3></div>' +
      '<div class="kpi">' + esc(value) + '</div>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div>';
  }
  function errBox(e) { return '<div class="panel"><div class="err">' + esc(e.message || String(e)) + '</div></div>'; }

  /* ---------------- agents (all roles; BDOs get restricted columns) ---------------- */
  /* phone renders as a tap-to-call link - field BDOs dial the agent in one tap */
  function telHtml(p) { return p ? '<a class="tel" href="tel:' + esc(p) + '">' + esc(p) + '</a>' : '-'; }
  /* Which high-earner list an agent belongs to. A..E are the OM's commission
   * bands; F means he is not on the list at all. Shown on EVERY agent list so a
   * BDO instantly sees who is worth the trip. */
  function bandPill(band, count) {
    var b = band || 'F';
    var cls = (b === 'A' || b === 'B') ? 'fire' : (b === 'C' || b === 'D') ? 'gold' : (b === 'E' ? 'ok' : 'dim');
    /* with a count it is a tally of the whole list rather than one agent's band;
     * a nought band is dimmed so an empty LIST A cannot be mistaken for a full one */
    if (count !== undefined && count !== null && !count) cls = 'dim';
    return '<span class="pill ' + cls + '" title="' + esc(t('High-earner list')) + ' ' + b + '">' + t('LIST') + ' ' + b +
      (count === undefined || count === null ? '' : ' <b>' + fmt(count) + '</b>') + '</span>';
  }
  /* TRANSACTION ACCELERATION on one agent: his Withdraw Target, what he has
   * done against it, and what is left. Green once he has done all of it. A
   * target that only the fixed (database) file has given so far has nothing
   * done against it yet - that file carries no transactions. */
  function accelChip(a) {
    var x = a && a.accel; if (!x) return '';
    var tip = esc(t('Withdraw Target') + ' ' + fmt(x.target) + ' - ' + t('Withdraw transactions') + ' ' + fmt(x.txn) +
      (x.source === 'fixed' ? ' (' + t('target from the database file; no performance file yet') + ')' : ''));
    if (x.done) return '<span class="kchip done" title="' + tip + '">' + svg('zap') + ' ' + t('Accel achieved') +
      ' <small>' + fmt(x.txn) + '/' + fmt(x.target) + '</small></span>';
    return '<span class="kchip bad-off" title="' + tip + '">' + svg('zap') + ' ' + fmt(x.left) + ' ' + t('left') +
      ' <small>' + fmt(x.txn) + '/' + fmt(x.target) + '</small></span>';
  }
  function accelRowCls(a) { return a && a.accel && a.accel.done ? ' class="accel-done"' : ''; }
  /*
   * THE ACCELERATION RACE (v1.97): the tick an officer puts on an agent he
   * believes has reached his withdraw target. Only while the OM has the
   * ticking open, only on an agent the file does not already show finished.
   * Once ticked it reads "waiting for the file" until the next performance
   * upload confirms it or says he is still short - and then he can be ticked
   * again when he really is there.
   */
  function accelClaimHtml(a, editable) {
    var x = a && a.accel; if (!x || x.done) return '';
    var c = a.accelClaim;
    var me = state.user ? state.user.username : '';
    var tick = (editable && state.accelOpen && can('mybase', 'e') && !isOfficeRole())
      ? '<button class="kchip todo" data-action="accelClaim" data-id="' + a.id + '">' + svg('check') + ' ' + t('Mark finished') + '</button>'
      : '';
    if (!c) return tick;
    if (c.status === 'pending' || c.status === 'confirmed') {
      var rm = c.status === 'pending' && ((c.by === me && can('mybase', 'e')) || isManager())
        ? ' <button class="kchip-x" title="' + esc(t('Remove this tick')) + '" aria-label="' + esc(t('Remove this tick')) + '" data-action="accelUnclaim" data-id="' + a.id + '">&times;</button>'
        : '';
      return '<span class="kchip claim' + (c.status === 'confirmed' ? ' ok' : '') + '" title="' + esc(t('Ticked finished by') + ' ' + c.by + ' ' + c.at) + '">' +
        svg('check') + ' ' + (c.status === 'confirmed' ? t('Finished - file confirms') : t('Ticked finished')) +
        ' <small>' + esc(c.by) + '</small>' + rm + '</span>';
    }
    /* the file disagreed: say so, and let him tick again once the agent is there */
    return '<span class="kchip bad-off" title="' + esc(t('Ticked by') + ' ' + c.by + ' ' + c.at) + '">' +
      (c.status === 'short' ? t('File: still short') : t('Not in the file')) + '</span>' + tick;
  }
  /*
   * IS THE RACE OPEN? Said in one line above the lists (v1.98.1). Ticking
   * starts closed, and while it was closed the Mark finished button simply
   * did not appear - nothing on the screen said why. The OM gets the switch
   * right here; an officer is told what to do, or (where always) that it is
   * the OM who opens it.
   */
  function raceBanner(always) {
    var on = !!state.accelOpen;
    if (isManager()) {
      return '<div class="race-banner' + (on ? ' on' : '') + '">' + svg('zap') + '<span>' +
        (on ? t('Txn acceleration ticking is OPEN - BDOs can mark agents finished.')
            : t('Txn acceleration ticking is CLOSED - BDOs cannot mark agents finished until you open it.')) + '</span>' +
        '<button class="' + (on ? 'ghost' : 'btn') + ' mini" data-action="accelToggle" data-open="' + (on ? '0' : '1') + '">' +
        (on ? t('Close ticking') : t('Open ticking')) + '</button></div>';
    }
    if (!can('mybase', 'e') || (!on && !always)) return '';
    return '<div class="race-banner' + (on ? ' on' : '') + '">' + svg('zap') + '<span>' +
      (on ? t('Ticking is open: tap Mark finished on an agent once he has reached his withdraw target.')
          : t('Ticking finished agents is closed for now - your OM opens it.')) + '</span></div>';
  }
  function claimPill(st, left) {
    if (st === 'confirmed') return '<span class="pill ok">' + t('Confirmed') + '</span>';
    if (st === 'short') return '<span class="pill bad">' + t('Still short') + (left > 0 ? ' ' + fmt(left) : '') + '</span>';
    if (st === 'nofile') return '<span class="pill dim">' + t('Not in the file') + '</span>';
    return '<span class="pill gold">' + t('Waiting for the file') + '</span>';
  }
  function accelClaim(node) {
    var id = node.getAttribute('data-id');
    node.disabled = true;
    api('accel_claim', { body: { agentId: id } }).then(function () {
      toast(t('Ticked - the next performance file will check it'), 'ok');
      var me = state.user ? state.user.username : '';
      node.outerHTML = '<span class="kchip claim">' + svg('check') + ' ' + t('Ticked finished') + ' <small>' + esc(me) + '</small>' +
        ' <button class="kchip-x" title="' + esc(t('Remove this tick')) + '" aria-label="' + esc(t('Remove this tick')) + '" data-action="accelUnclaim" data-id="' + esc(id) + '">&times;</button></span>';
      if (elById('raceBox')) accelRaceLoad();
    }).catch(function (e) {
      node.disabled = false;
      if (node.getAttribute('data-label')) node.innerHTML = node.getAttribute('data-label');
      toast(e.message, 'err');
    });
  }
  /*
   * THE RACE PAGE (v1.98): the board, and for an officer his own agents still
   * short of their withdraw target - fewest left first, each with the tick -
   * so he can work the race from one place.
   */
  function viewRace(v) {
    var mine = !isManager() && can('mybase', 'v');
    v.innerHTML = '<h1 class="page-title">' + t('Txn Acceleration') + '</h1>' +
      '<p class="page-sub">' + (mine
        ? t('Tick each agent of yours once he has reached his withdraw target. The next performance file checks every tick.')
        : t('Every BDO\'s ticks today and this month, checked by each performance file.')) + '</p>' +
      (mine ? '<div id="raceBan">' + raceBanner(true) + '</div>' : '') +
      '<div id="raceBox"><div class="note">' + t('Loading') + '...</div></div>' +
      (mine ? '<div id="raceMine"></div>' : '');
    accelRaceLoad();
    if (mine) raceMineLoad();
  }
  function raceMineLoad() {
    var box = elById('raceMine'); if (!box) return;
    api('followup', { qs: '&month=' + encodeURIComponent(state.openMonth || curMonth()) }).then(function (d) {
      if (d.accelClaimsOpen != null) state.accelOpen = !!d.accelClaimsOpen;
      var rbn = elById('raceBan'); if (rbn) rbn.innerHTML = raceBanner(true);
      var b2 = elById('raceMine'); if (!b2) return;
      b2.innerHTML = raceMineHtml(d);
      var sb = elById('raceSearch');
      if (sb) sb.addEventListener('input', function () {
        var q = sb.value.trim().toLowerCase();
        b2.querySelectorAll('tbody tr[data-s]').forEach(function (tr) {
          tr.style.display = !q || tr.getAttribute('data-s').indexOf(q) >= 0 ? '' : 'none';
        });
      });
    }).catch(function (e) { var b3 = elById('raceMine'); if (b3) b3.innerHTML = errBox(e); });
  }
  function raceMineHtml(d) {
    var editable = d.month === (state.openMonth || d.month);
    var rows = (d.accel || []).map(function (a, i) {
      return '<tr data-s="' + esc(((a.name || '') + ' ' + (a.acc || '') + ' ' + (a.branch || '')).toLowerCase()) + '">' +
        '<td class="c-meta" data-l="No.">' + (i + 1) + '</td>' +
        '<td class="c-name">' + esc(a.name) + ' ' + bandPill(a.band) + '<div class="note">' + esc(a.acc) + '</div></td>' +
        '<td class="c-meta" data-l="phone">' + telHtml(a.phone) + '</td>' +
        '<td class="c-meta" data-l="branch">' + esc(a.branch || '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Txn / target')) + '">' + fmt(a.txn) + ' / ' + fmt(a.target) + '</td>' +
        '<td class="c-kpis"><span class="kchip bad-off">' + fmt(a.left) + ' ' + t('left') + '</span>' +
        accelClaimHtml({ id: a.id, accel: { done: false }, accelClaim: a.claim }, editable) + '</td></tr>';
    }).join('') || '<tr><td colspan="6">' + emptyState('zap', t('Nobody pending'),
      d.accelTotal ? t('Every agent with a target has reached it.') : t('No withdraw targets yet this month.')) + '</td></tr>';
    return '<div class="panel"><h2>' + svg('users') + t('My agents still short') + ' (' + fmt((d.accel || []).length) + ')</h2>' +
      '<p class="note">' + fmt(d.accelDone) + ' ' + t('of') + ' ' + fmt(d.accelTotal) + ' ' +
      t('achieved in the file. Fewest transactions left at the top.') + '</p>' +
      ((d.accel || []).length > 8
        ? '<div class="field" style="margin-bottom:10px"><label>' + t('Search') + '</label><input id="raceSearch" autocomplete="off" placeholder="' +
          esc(t('name, acc, branch...')) + '"></div>' : '') +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>No.</th><th>' + t('Agent') + '</th><th>' + t('Phone') +
      '</th><th>' + t('Branch') + '</th><th>' + t('Txn / target') + '</th><th>' + t('Left') + '</th></tr></thead><tbody>' + rows +
      '</tbody></table></div></div>';
  }
  /*
   * UNSERVED LAST MONTH (v1.99). The OM uploads, at the start of each month,
   * the Excel of transacting agents nobody served last month (Acc Number,
   * Acc Name, Branch, Activation Status). A BDO sees the ones in his own
   * branches, and whether anybody has served each one yet this month.
   */
  function monthText(ym) {
    if (!ym) return '';
    var d = new Date(ym + '-01T00:00:00');
    return isNaN(d) ? ym : d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }
  function prevMonthOf(ym) {
    var y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)) - 1;
    if (m < 1) { m = 12; y--; }
    return y + '-' + String(m).padStart(2, '0');
  }
  function viewUnserved(v) {
    var mgr = isManager();
    var def = prevMonthOf(state.openMonth || curMonth());
    v.innerHTML = '<h1 class="page-title">' + t('Unserved Last Month') + '</h1>' +
      '<p class="page-sub">' + (mgr
        ? t('Upload at the start of every month: the transacting agents nobody served last month. Each BDO sees the ones in his branches.')
        : t('Transacting agents in your branches that nobody served last month. Serve them first this month.')) + '</p>' +
      (mgr ? '<div class="panel"><h2>' + svg('upload') + t('Upload last month\'s unserved agents') + '</h2>' +
        '<p class="note">' + t('Excel columns: Acc Number, Acc Name, Branch, Activation Status. Uploading the same month again replaces its list.') + '</p>' +
        '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">' +
        '<div class="field"><label>' + t('Month they were unserved') + '</label><input type="month" id="unsMonth" value="' + esc(def) + '"></div>' +
        '<div class="field"><label>' + t('Excel file') + '</label><input type="file" id="unsFile" accept=".xlsx,.xls,.csv"></div>' +
        '<button class="btn" data-action="unservedUpload">' + svg('upload') + ' ' + t('Upload') + '</button></div>' +
        '<div id="unsResult" style="margin-top:8px"></div></div>' : '') +
      '<div id="unsBox"><div class="note">' + t('Loading') + '...</div></div>';
    unservedLoad(state._unsMonth || '');
  }
  function unservedLoad(month) {
    api('unserved_get', { qs: month ? '&month=' + encodeURIComponent(month) : '' }).then(function (d) {
      state._uns = d;
      var box = elById('unsBox'); if (!box) return;
      box.innerHTML = unservedHtml(d);
      var sb = elById('unsSearch');
      if (sb) sb.addEventListener('input', function () {
        var q = sb.value.trim().toLowerCase();
        box.querySelectorAll('tbody tr[data-s]').forEach(function (tr) {
          tr.style.display = !q || tr.getAttribute('data-s').indexOf(q) >= 0 ? '' : 'none';
        });
      });
    }).catch(function (e) { var b = elById('unsBox'); if (b) b.innerHTML = errBox(e); });
  }
  function unservedHtml(d) {
    var items = d.items || [];
    if (!(d.months || []).length) {
      return '<div class="panel">' + emptyState('alert', t('No list yet'),
        d.manager ? t('Upload last month\'s unserved agents above.') : t('Your OM has not uploaded last month\'s unserved agents yet.')) + '</div>';
    }
    if (!d.manager && !(d.branches || []).length) {
      return '<div class="panel">' + emptyState('alert', t('No branch assigned'),
        t('This list shows the agents in your branches. Ask your OM to assign you a branch.')) + '</div>';
    }
    var chips = (d.months || []).map(function (m) {
      return '<button class="role-chip' + (m.month === d.month ? ' active' : '') + '" data-action="unservedMonth" data-v="' + esc(m.month) + '">' +
        esc(monthText(m.month)) + (d.manager ? ' <b>' + fmt(m.count) + '</b>' : '') + '</button>';
    }).join('');
    var servedNow = items.filter(function (a) { return a.servedBy; }).length;
    var rows = items.map(function (a, i) {
      var st = (a.actStatus || '').toUpperCase();
      var stPill = st ? '<span class="pill ' + (st.indexOf('IN') === 0 || st.indexOf('NOT') === 0 || st.indexOf('DORM') === 0 ? 'bad' : 'ok') + '">' + esc(st) + '</span>' : '-';
      var now = a.servedBy
        ? '<span class="pill ok">' + t('Served by') + ' ' + esc(a.servedByName || a.servedBy) + '</span>'
        : '<span class="pill bad">' + t('Not yet') + '</span>';
      return '<tr data-s="' + esc(((a.name || '') + ' ' + (a.acc || '') + ' ' + (a.branch || '')).toLowerCase()) + '">' +
        '<td class="c-meta" data-l="No.">' + (i + 1) + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Acc number')) + '">' + esc(a.acc) + '</td>' +
        '<td class="c-name">' + esc(a.name || '-') + '</td>' +
        '<td class="c-meta" data-l="branch">' + esc(a.branch || '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Activation status')) + '">' + stPill + '</td>' +
        '<td class="c-meta" data-l="phone">' + (a.phone ? telHtml(a.phone) : '-') + '</td>' +
        '<td class="c-meta" data-l="location">' + (a.id ? locCellHtml(a) : '<span class="note">' + t('Not in the agent list') + '</span>') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('This month')) + '">' + now + '</td></tr>';
    }).join('') || '<tr><td colspan="8">' + emptyState('check', t('Nobody here'),
      d.manager ? t('This month\'s list is empty.') : t('No unserved agents in your branches for this month.')) + '</td></tr>';
    return '<div class="panel">' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">' + chips + '<div class="spacer"></div>' +
      (d.manager ? '<button class="ghost mini" data-action="unservedErase" data-v="' + esc(d.month) + '">' + t('Remove this month') + '</button>' : '') + '</div>' +
      '<h2>' + svg('alert') + t('Unserved in') + ' ' + esc(monthText(d.month)) + ' (' + fmt(items.length) + ')</h2>' +
      '<p class="note">' + fmt(servedNow) + ' ' + t('of') + ' ' + fmt(items.length) + ' ' + t('served so far this month.') +
      (!d.manager ? ' ' + t('Your branches') + ': ' + esc((d.branches || []).join(', ')) : '') + '</p>' +
      (items.length > 8 ? '<div class="field" style="margin-bottom:10px"><label>' + t('Search') + '</label><input id="unsSearch" autocomplete="off" placeholder="' +
        esc(t('name, acc, branch...')) + '"></div>' : '') +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>No.</th><th>' + t('Acc number') + '</th><th>' + t('Acc name') +
      '</th><th>' + t('Branch') + '</th><th>' + t('Activation status') + '</th><th>' + t('Phone') + '</th><th>' + t('Location') +
      '</th><th>' + t('This month') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  function unservedUpload() {
    var month = (elById('unsMonth') || {}).value || '';
    var box = elById('unsResult');
    if (!/^\d{4}-\d{2}$/.test(month)) { toast(t('Pick the month they were unserved'), 'warn'); return; }
    readExcel(elById('unsFile'), function (rows) {
      if (box) box.innerHTML = '<span class="note">' + t('Importing') + ' ' + fmt(rows.length) + ' ' + t('rows...') + '</span>';
      api('unserved_upload', { body: { month: month, rows: rows } }).then(function (d) {
        if (box) box.innerHTML = '<span class="pill ok">' + fmt(d.count) + ' ' + t('unserved agents saved for') + ' ' + esc(monthText(d.month)) + '</span>';
        toast(fmt(d.count) + ' ' + t('unserved agents saved'), 'ok');
        state._unsMonth = d.month;
        unservedLoad(d.month);
      }).catch(function (e) { if (box) box.innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
    });
  }
  /*
   * ===================== CRDB DAILY (v2.0) =====================
   * The bank's own servicing file, mailed every morning: every till's float
   * to every agent this month and yesterday, and the mapped agents nobody
   * served yet. The OM uploads it; everybody sees where we stand, each till's
   * share, each BDO's tills and branches, and who is still not served.
   */
  function crdbMoney(n) {
    n = Number(n) || 0;
    var a = Math.abs(n);
    if (a >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return Math.round(n / 1e3) + 'K';
    return fmt(n);
  }
  function crdbPct(a, b) { return b > 0 ? Math.round(a / b * 1000) / 10 : 0; }
  function crdbDayText(d) {
    if (!d) return '';
    var x = new Date(d + 'T00:00:00');
    return isNaN(x) ? d : x.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }
  /* any Excel date the sheet may hold -> YYYY-MM-DD, or '' */
  function crdbYmd(v) {
    if (v === '' || v == null) return '';
    if (typeof v === 'number' && v > 20000 && v < 80000 && window.XLSX && XLSX.SSF) {
      var p = XLSX.SSF.parse_date_code(v);
      return p ? p.y + '-' + String(p.m).padStart(2, '0') + '-' + String(p.d).padStart(2, '0') : '';
    }
    if (v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0');
    var s = String(v).trim(), m;
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + '-' + m[2] + '-' + m[3];
    if ((m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/))) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    return '';
  }
  function crdbNorm(k) { return String(k == null ? '' : k).toLowerCase().replace(/[^a-z0-9]/g, ''); }
  /* a sheet as objects keyed by normalised header, the header row found by its names */
  function crdbRows(ws, must) {
    var aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true });
    for (var i = 0; i < Math.min(aoa.length, 30); i++) {
      var h = aoa[i].map(crdbNorm);
      if (must.every(function (k) { return h.indexOf(k) >= 0; })) {
        var out = [];
        for (var j = i + 1; j < aoa.length; j++) {
          var o = {}, any = false;
          h.forEach(function (k, c) { if (k) { o[k] = aoa[j][c]; if (aoa[j][c] !== '') any = true; } });
          if (any) out.push(o);
        }
        return { rows: out, aoa: aoa, at: i };
      }
    }
    return { rows: [], aoa: aoa, at: -1 };
  }
  /* the whole CRDB workbook -> what crdb_upload takes, plus a proposed day */
  function crdbParse(wb) {
    var names = wb.SheetNames;
    var sName = names.filter(function (n) { return /served/i.test(n) && !/un\s*served|not\s*served/i.test(n); })[0];
    var uName = names.filter(function (n) { return /un\s*served|not\s*served/i.test(n); })[0];
    var sr = null;
    [sName].concat(names).forEach(function (n) {
      if (sr || !n) return;
      var r = crdbRows(wb.Sheets[n], ['sa', 'agent', 'mvalue']);
      if (r.rows.length) sr = r;
    });
    if (!sr) throw new Error(t('No sheet with SA, AGENT and M_VALUE columns - is this the CRDB servicing file?'));
    var num = function (v) { var n = Number(String(v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; };
    var yDay = '';
    var served = sr.rows.map(function (r) {
      var d = crdbYmd(r.ytransdate);
      if (d && d > yDay) yDay = d;
      return { pos: String(r.sa).trim(), acc: String(r.agent).trim(), name: String(r.agentname || '').trim(),
        mv: num(r.mvalue), mvol: num(r.mvol), yv: num(r.yvalue), yvol: num(r.yvol),
        ov: num(r.mservedvalue), ovol: num(r.mservedvol), iv: num(r.mreceivedvalue), ivol: num(r.mreceivedvol) };
    }).filter(function (r) { return r.pos && r.acc; });
    var unserved = [], mapped = 0, repDay = '';
    if (uName) {
      var ur = crdbRows(wb.Sheets[uName], ['agent', 'agentname']);
      unserved = ur.rows.map(function (r) {
        var d = crdbYmd(r.reportdate); if (d && d > repDay) repDay = d;
        return { acc: String(r.agent).trim(), name: String(r.agentname || '').trim() };
      }).filter(function (r) { return r.acc; });
      /* the bank's own summary line: TOTAL MAPPED AGENTS */
      for (var i = 0; i < Math.min(ur.aoa.length, 10); i++) {
        var c = ur.aoa[i].map(crdbNorm).indexOf('totalmappedagents');
        if (c >= 0 && ur.aoa[i + 1]) { mapped = num(ur.aoa[i + 1][c]); break; }
      }
    }
    /* the report covers yesterday: the newest Y_TRANSDATE, else the day before REPORT_DATE */
    var day = yDay;
    if (!day && repDay) { var x = new Date(repDay + 'T12:00:00'); x.setDate(x.getDate() - 1); day = crdbYmd(x); }
    var tot = { yv: 0, yvol: 0, mv: 0, mvol: 0 }, yA = {}, mA = {};
    served.forEach(function (r) {
      tot.yv += r.yv; tot.yvol += r.yvol; tot.mv += r.mv; tot.mvol += r.mvol;
      if (r.yvol > 0) yA[r.acc] = 1; if (r.mvol > 0) mA[r.acc] = 1;
    });
    tot.yAgents = Object.keys(yA).length; tot.mAgents = Object.keys(mA).length;
    return { day: day, served: served, unserved: unserved, mapped: mapped || (tot.mAgents + unserved.length), tot: tot, hasUnserved: !!uName };
  }
  function crdbPick() {
    var inp = elById('crdbFile'), box = elById('crdbPrev');
    var f = inp && inp.files && inp.files[0];
    if (!f || !box) return;
    if (!xlsxReady()) return;
    box.innerHTML = '<span class="note">' + t('Reading') + '...</span>';
    var rd = new FileReader();
    rd.onload = function (e) {
      try {
        var p = crdbParse(XLSX.read(new Uint8Array(e.target.result), { type: 'array' }));
        state._crdbParsed = p;
        box.innerHTML = '<div class="crdb-prev">' +
          '<div class="field"><label>' + t('Report for (the day the float was served)') + '</label><input type="date" id="crdbDay" value="' + esc(p.day) + '"></div>' +
          '<div class="note">' + fmt(p.served.length) + ' ' + t('till-agent rows') + ' &middot; ' +
          t('yesterday') + ' <b>' + fmt(p.tot.yv) + ' TZS</b> / ' + fmt(p.tot.yvol) + ' ' + t('txns') + ' / ' + fmt(p.tot.yAgents) + ' ' + t('agents') + ' &middot; ' +
          t('MTD') + ' <b>' + fmt(p.tot.mv) + ' TZS</b> / ' + fmt(p.tot.mvol) + ' ' + t('txns') + ' &middot; ' +
          fmt(p.tot.mAgents) + ' / ' + fmt(p.mapped) + ' ' + t('agents served') + ' &middot; ' +
          (p.hasUnserved ? fmt(p.unserved.length) + ' ' + t('not served') : '<span class="crdb-down">' + t('no Unserved Agents sheet') + '</span>') + '</div>' +
          '<p class="note">' + t('Check these match the bank\'s mail, then save.') + '</p>' +
          '<button class="btn" data-action="crdbSave">' + svg('upload') + ' ' + t('Save this day') + '</button></div>';
      } catch (err) { state._crdbParsed = null; box.innerHTML = '<span class="err">' + esc(err.message) + '</span>'; }
    };
    rd.readAsArrayBuffer(f);
  }
  function crdbSave() {
    var p = state._crdbParsed, box = elById('crdbPrev');
    if (!p) { toast(t('Choose the CRDB file first'), 'warn'); return; }
    var day = (elById('crdbDay') || {}).value || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { toast(t('Pick the day the report is for'), 'warn'); return; }
    if (box) box.innerHTML = '<span class="note">' + t('Saving') + '...</span>';
    api('crdb_upload', { body: { day: day, served: p.served, unserved: p.unserved, mapped: p.mapped } }).then(function (d) {
      state._crdbParsed = null;
      var fi = elById('crdbFile'); if (fi) fi.value = '';
      if (box) box.innerHTML = '<span class="pill ok">' + t('Saved') + ' ' + esc(crdbDayText(d.day)) + ': ' + fmt(d.servedRows) + ' ' + t('rows') + ', ' +
        fmt(d.unserved) + ' ' + t('not served') + '</span>' +
        (d.closed ? ' <span class="note">' + t('The month is closed, so no served marks were added.') + '</span>'
          : ' <span class="pill ok">' + fmt(d.credited) + ' ' + t('agents newly marked served for the month') + '</span>') +
        (d.told ? ' <span class="pill ok">' + fmt(d.told) + ' ' + t('BDOs told what their branches did yesterday') + '</span>' : '') +
        (d.notListed ? ' <span class="note">' + fmt(d.notListed) + ' ' + t('served agents are not in our agent list, so they could not be marked.') + '</span>' : '') +
        (d.latest ? '' : ' <span class="note">' + t('An older day than the newest one saved: only its own day was filled, the month lists stay on the newest file.') + '</span>');
      toast(t('CRDB file saved'), 'ok');
      state._crdbMonth = d.month;
      /* every BDO's served / not-served workbooks, zipped, straight after the upload (v2.4) */
      crdbLoad(d.month, function () { crdbZip(); });
    }).catch(function (e) { if (box) box.innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
  }
  /*
   * ===================== THE DOWNLOADS WINDOW =====================
   *
   * Every file this app can produce, in one place - and the only place it
   * produces one.
   *
   * There were twenty-seven download buttons scattered across eleven screens:
   * two on the agent list, three in the officer window, three more behind the
   * monthly weights, one hidden at the bottom of a drill-down nobody opens.
   * Nobody could answer "what can I get out of this system?" without touring
   * the whole app, and the OM who needed last month's agent workbook had to
   * remember which screen was hiding it. Worse, half of them only worked if
   * the screen behind them happened to be loaded on the right month.
   *
   * So the exports moved here, and every other screen kept only the table you
   * are looking at. Each entry fetches exactly what it needs for the month,
   * officer or day you pick in this window - nothing depends on where you
   * have been first. The builders themselves were not rewritten: the same
   * code makes the same workbook it always did, so a file that came out of
   * this app last month comes out identical today.
   */
  var DL_TAB_LABELS = { pics: 'Reports to send', lists: 'Agents and lists', team: 'Officers and months',
                        safe: 'The office\'s own copy' };
  function dlMonth() { return state._dlMonth || state.openMonth || curMonth(); }
  /* require_officer_view() in lib/helpers.php, mirrored: the team leader reads
   * the officers without being a manager */
  function dlOfficerView() { return isManager() || (!isFieldUser() && can('reports', 'v')); }
  /* The till report prints every till in the office, whose it is and what it
   * served - the whole team on one sheet. The CRDB screen shows an officer
   * HIS tills; this is not his to take away, so it stays with the office. */
  function dlTillOk() { return isManager() || (can('crdb', 'v') && !isFieldUser()); }
  /*
   * WHO MAY TAKE WHAT. Each entry carries the same test its old screen
   * carried, so moving the button changed nobody's rights: an officer still
   * gets the handful that were his (his follow-up, the unserved list, the
   * race, the bank's file) and management still gets the rest. A tab with no
   * entry for this user is not drawn, and a user with no entry at all never
   * sees the window.
   */
  var DL_ITEMS = [
    /* ---------------- agents and lists ---------------- */
    { k: 'agents_all', g: 'lists', needs: [], fmt: 'Excel',
      label: 'Every agent, one sheet per BDO',
      note: 'The whole agent database as it stands now: account, name, phone, branch, location.',
      ok: function () { return isManager(); },
      run: function () { agentsExportAll(); } },
    { k: 'locations', g: 'lists', needs: [], fmt: 'Excel',
      label: 'Agents with a physical location',
      note: 'Only the agents somebody has actually found and written down, with who entered it and when.',
      ok: function () { return can('agents', 'v'); },
      run: function () { locExport(); } },
    { k: 'unserved', g: 'lists', needs: ['month'], fmt: 'Excel',
      label: 'Unserved agents of a month',
      note: 'Every agent the bank shows transacting whom nobody served, with his branch and location.',
      ok: function () { return isManager() || can('mybase', 'v'); },
      run: function (p) { api('unserved_get', { qs: '&month=' + encodeURIComponent(p.month) })
        .then(function (d) { state._uns = d; unservedExcel(); }); } },
    { k: 'crdb_excel', g: 'lists', needs: ['month'], fmt: 'Excel',
      label: 'The bank\'s daily file, month to date',
      note: 'Day by day, till by till, officer by officer, and both agent lists - the CRDB screen as a workbook.',
      ok: function () { return isManager() || can('crdb', 'v') || can('mybase', 'v'); },
      run: function (p) { api('crdb_get', { qs: '&month=' + encodeURIComponent(p.month) })
        .then(function (d) { state._crdb = d; crdbExcel(); }); } },
    { k: 'crdb_zip', g: 'lists', needs: ['month'], fmt: 'ZIP',
      label: 'One folder per BDO (bank file)',
      note: 'His served and not-served workbooks, ready to forward to each officer.',
      ok: function () { return isManager(); },
      run: function (p) { api('crdb_get', { qs: '&month=' + encodeURIComponent(p.month) })
        .then(function (d) { state._crdb = d; crdbZip(); }); } },
    { k: 'race', g: 'lists', needs: [], fmt: 'Excel',
      sel: { label: 'Which days', opts: [['today', 'Today'], ['month', 'This month, per officer']] },
      label: 'Acceleration ticks',
      note: 'Who ticked an agent into his withdraw target, and whether the file has confirmed it.',
      ok: function () { return isManager() || can('mybase', 'v'); },
      run: function (p) { api('accel_race').then(function (d) {
        state._race = d; state._raceList = p.sel === 'month' ? 'month' : 'today'; raceExcel(); }); } },
    /* the two the office used to build by hand every month (v2.6) */
    { k: 'accel_sheet', g: 'lists', needs: ['month'], fmt: 'Excel',
      label: 'Agent withdraw progress, by BDO',
      note: 'Every agent with a withdraw target: what he was given, what he has done, what is left, his bonus and the share finished - with a bar down the last column.',
      ok: function () { return dlOfficerView(); },
      run: function (p) { return api('accel_sheet', { qs: '&month=' + encodeURIComponent(p.month) }).then(accelXlsx); } },
    { k: 'inactive_sheet', g: 'lists', needs: ['month'], fmt: 'Excel',
      label: 'Inactive and at-risk agents, by BDO',
      note: 'Everyone who has gone inactive, and everyone still active who will have been 30 days without a transaction by the end of the month. One sheet for the office, then one per officer.',
      ok: function () { return dlOfficerView(); },
      run: function (p) { return api('inactive_sheet', { qs: '&month=' + encodeURIComponent(p.month) }).then(inactiveXlsx); } },
    { k: 'sweep', g: 'lists', needs: ['sweep'], fmt: 'Excel',
      label: 'An activeness sweep',
      note: 'Every agent in the chosen sweep with the answer his officer brought back.',
      ok: function () { return isManager(); },
      run: function (p) { if (!p.sweep) { toast(t('Pick a sweep first'), 'warn'); return; } sweepExport(p.sweep); } },
    { k: 'live', g: 'lists', needs: ['date'], fmt: 'Excel',
      label: 'The live board of a day',
      note: 'Every KPI the officers ticked on that day, with the hour and the agent.',
      ok: function () { return isManager(); },
      run: function (p) {
        var day = p.date || isoToday();
        api('live_today', { qs: '&date=' + day + '&dateFrom=' + day + '&dateTo=' + day + '&from=00:00&to=23:59' })
          .then(function (d) { state._live = d; liveDownload(); });
      } },
    /* ---------------- officers, months and flags ---------------- */
    { k: 'bdos_window', g: 'team', needs: ['month'], fmt: 'Excel',
      label: 'The officer window of a month',
      note: 'Every officer: his round, his coverage, his high earners and his score, one row each.',
      ok: function () { return dlOfficerView(); },
      run: function (p) { api('bdos', { qs: '&month=' + encodeURIComponent(p.month) })
        .then(function (d) { state._bdos = d; bdosDownload(); }); } },
    { k: 'followup', g: 'team', needs: ['month', 'bdo'], fmt: 'Excel',
      label: 'Follow-up list of one officer',
      note: 'What he lost, what he has not visited and what is still short of its withdraw target.',
      ok: function () { return isManager() || can('mybase', 'v'); },
      run: function (p) {
        var qs = '&month=' + encodeURIComponent(p.month) + (p.bdo ? '&bdo=' + encodeURIComponent(p.bdo) : '');
        api('followup', { qs: qs }).then(function (d) { state._fu = d; followupExport(); });
      } },
    { k: 'flags', g: 'team', needs: ['month'], fmt: 'Excel',
      label: 'Flags of a month, one sheet per BDO',
      note: 'Every claim the performance file did not confirm, and who it was claimed by.',
      ok: function () { return isManager(); },
      run: function (p) { api('flags_get', { qs: '&month=' + encodeURIComponent(p.month) })
        .then(function (d) { state._flags = d; flagsDownload(); }); } },
    { k: 'combined', g: 'team', needs: ['month'], fmt: 'Excel',
      label: 'Real performance (file plus field)',
      note: 'The uploaded file\'s result, the field work it does not contain yet, and the honest sum.',
      ok: function () { return isManager(); },
      run: function (p) { api('combined_performance', { qs: '&month=' + encodeURIComponent(p.month) + '&station=' })
        .then(function (d) { state._combined = d; cbDownload(); }); } },
    { k: 'he_ns', g: 'team', needs: ['month'], fmt: 'Excel',
      label: 'High earners nobody has served',
      note: 'Pick a commission range; every agent comes with the officer who holds him and his location.',
      ok: function () { return dlOfficerView(); },
      run: function (p) { state._heMonth = p.month; heNotServedAsk(); } },
    /* one entry each, not four: the officer box decides whose, and "every
     * officer" is its first choice - which is what the pair of all-officer
     * entries was for (v2.7) */
    { k: 'he_xls', g: 'team', needs: ['month', 'bdo'], optAll: true, fmt: 'Excel',
      label: 'High earners, officer by officer',
      note: 'His biggest agents, served and not. Leave the box on every officer for the whole team.',
      ok: function () { return dlOfficerView(); },
      run: function (p) { heReport(p.bdo || '', 'excel', p.month); } },
    { k: 'he_doc', g: 'team', needs: ['month', 'bdo'], optAll: true, fmt: 'Word',
      label: 'High earners, officer by officer (Word)',
      note: 'The same list as a document, for printing or attaching to a letter.',
      ok: function () { return dlOfficerView(); },
      run: function (p) { heReport(p.bdo || '', 'word', p.month); } },
    { k: 'momx', g: 'team', needs: ['month'], fmt: 'Excel',
      sel: { label: 'Arrangement', opts: [['all', 'One sheet: officers down, months across'],
                                          ['each', 'A sheet per month'],
                                          ['one', 'The month above, with every KPI']] },
      label: 'BDO monthly weights',
      note: 'The score every officer achieved month by month, and the average he is actually running at.',
      ok: function () { return can('targets', 'v'); },
      run: function (p) {
        if (p.sel === 'one') { momxOne(p.month); return; }
        return api('bdo_month_matrix', { qs: '&months=' + (state._momxMonths || 12) })
          .then(function (d) { state._momx = d; if (p.sel === 'each') momxEach(); else momxAll(); });
      } }
  ];
  function dlItem(k) {
    for (var i = 0; i < DL_ITEMS.length; i++) if (DL_ITEMS[i].k === k) return DL_ITEMS[i];
    return null;
  }
  function dlGroup(g) { return DL_ITEMS.filter(function (it) { return it.g === g && it.ok(); }); }
  /* the picture reports need the scorecard, which is management's; the till
   * report needs the bank's file. The two moved panels (prepared reports, the
   * date-range report) are management's as they always were. */
  function dlTabs() {
    var out = [];
    if (isManager() || dlTillOk()) out.push('pics');
    if (dlGroup('lists').length || isManager()) out.push('lists');
    if (dlGroup('team').length || isManager()) out.push('team');
    /* the backup is management's own: it carries the whole office's evidence */
    if (isManager()) out.push('safe');
    return out;
  }
  function viewDownloads(v) {
    var tabs = dlTabs();
    if (!tabs.length) { v.innerHTML = '<div class="panel"><p class="note">' + t('You have no downloads.') + '</p></div>'; return; }
    if (tabs.indexOf(state._dlTab) < 0) state._dlTab = tabs[0];
    v.innerHTML = '<h1 class="page-title">' + t('Downloads') + '</h1>' +
      '<p class="page-sub">' + t('Every file this app can produce, in one place. Pick the month, the officer or the day here - nothing depends on which screen you opened first.') + '</p>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">' +
      tabs.map(function (k) {
        return '<button class="role-chip' + (k === state._dlTab ? ' active' : '') + '" data-action="dlTab" data-v="' + k + '">' +
          esc(t(DL_TAB_LABELS[k])) + '</button>';
      }).join('') + '</div>' +
      '<div id="dlBox"></div>';
    dlPaint();
  }
  function dlPaint() {
    var box = elById('dlBox');
    if (!box) return;
    var tab = state._dlTab || 'pics';
    box.innerHTML = tab === 'pics' ? dlPicsHtml()
      : tab === 'safe' ? dlSafeHtml()
      : (dlMonthBar() + (tab === 'lists'
          ? dlRowsHtml('lists') + (isManager() ? rangeReportPanel() : '')
          : (isManager() ? reportPanelHtml() : '') + dlRowsHtml('team')));
    if (tab === 'pics') { dlCardLoad(); if (dlTillOk()) dlTillLoad(); }
    else if (tab === 'safe') dlSafeLoad();
    else dlFill();
  }
  /* one month for the whole tab - every entry that needs one reads this */
  function dlMonthBar() {
    return '<div class="toolbar"><div class="field"><label>' + t('Month') + '</label>' +
      '<input id="dlMonth" type="month" value="' + esc(dlMonth()) + '" data-change="dlMonth"></div>' +
      '<span class="note">' + t('Everything below that needs a month uses this one.') + '</span></div>';
  }
  function dlRowsHtml(g) {
    var rows = dlGroup(g);
    if (!rows.length) return '';
    return '<div class="panel"><h2>' + svg('download') +
      t(g === 'lists' ? 'Lists and files' : 'Officers, months and flags') + '</h2>' +
      '<div class="dl-list">' + rows.map(function (it) {
        return '<div class="dl-row" data-k="' + it.k + '">' +
          '<div class="dl-what"><b>' + esc(t(it.label)) + '</b>' +
          '<div class="note">' + esc(t(it.note)) + '</div></div>' +
          (it.needs.indexOf('bdo') >= 0 && dlOfficerView()
            ? '<select class="dlBdo"' + (it.optAll ? ' data-all="1"' : '') +
              ' aria-label="' + esc(t('Officer')) + '"></select>' : '') +
          (it.sel ? '<select class="dlSel" aria-label="' + esc(t(it.sel.label)) + '">' +
            it.sel.opts.map(function (o) {
              return '<option value="' + esc(o[0]) + '">' + esc(t(o[1])) + '</option>';
            }).join('') + '</select>' : '') +
          (it.needs.indexOf('sweep') >= 0 ? '<select class="dlSweep" aria-label="' + esc(t('Sweep')) + '"></select>' : '') +
          (it.needs.indexOf('date') >= 0 ? '<input class="dlDate" type="date" value="' + esc(isoToday()) + '" max="' + esc(isoToday()) + '" aria-label="' + esc(t('Day')) + '">' : '') +
          '<button class="btn" data-action="dlGo" data-k="' + it.k + '">' + svg('download') + ' ' + esc(t(it.fmt || 'Excel')) + '</button>' +
          '</div>';
      }).join('') + '</div></div>';
  }
  /* the officer and sweep pickers, filled once for the whole tab */
  function dlFill() {
    var bs = document.querySelectorAll('select.dlBdo');
    if (bs.length) {
      api('bdos', { qs: '&month=' + encodeURIComponent(dlMonth()), silent: true }).then(function (d) {
        var opts = (d.rows || []).map(function (b) {
          return '<option value="' + esc(b.bdo) + '">' + esc(b.name || b.bdo) + '</option>';
        }).join('');
        Array.prototype.forEach.call(document.querySelectorAll('select.dlBdo'), function (s) {
          var all = s.getAttribute('data-all') ? '<option value="">' + esc(t('Every officer')) + '</option>' : '';
          s.innerHTML = all + (opts || (all ? '' : '<option value="">' + esc(t('no officers yet')) + '</option>'));
        });
      }, function () {});
    }
    var sw = document.querySelectorAll('select.dlSweep');
    if (sw.length) {
      api('sweep_progress', { silent: true }).then(function (d) {
        var list = d.sweeps || [];
        var opts = list.map(function (s) {
          return '<option value="' + esc(s.id) + '">' + esc(s.label || ('#' + s.id)) +
            (s.date_from ? ' (' + esc(s.date_from) + ' - ' + esc(s.date_to) + ')' : '') +
            (s.status === 'OPEN' ? ' *' : '') + '</option>';
        }).join('');
        Array.prototype.forEach.call(document.querySelectorAll('select.dlSweep'), function (s) {
          s.innerHTML = opts || '<option value="">' + esc(t('no sweep yet')) + '</option>';
        });
      }, function () {});
    }
    if (elById('repBdo')) reportBdosLoad();
  }

  /*
   * ---------------- THE OFFICE'S OWN COPY (v2.7) ----------------
   *
   * Everything else in this window is a report: lose it and you build it
   * again. These two cannot be rebuilt. The receipt photos are the evidence
   * behind every tick an officer claimed, and the database is every agent,
   * mark, upload and score the office has. Neither is in the code repository,
   * so a deploy cannot restore them, and both sit on one hosting account.
   *
   * They are also the only two files here the page never holds: hundreds of
   * megabytes of photographs would be built in memory and then handed to the
   * browser, which on a phone means a crash and no backup. The server streams
   * them straight to disk instead, which is why these two buttons point at a
   * URL and every other button on this screen builds its own bytes.
   */
  function bytesText(n) {
    n = Number(n) || 0;
    if (n >= 1073741824) return (n / 1073741824).toFixed(1) + ' GB';
    if (n >= 1048576) return Math.round(n / 1048576) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }
  /* the name here is only a fall-back: the server sends its own, with the day
   * in it. It is set at all so that the page can never NAVIGATE to the file -
   * which is what a link without it does when a header goes missing, losing
   * whatever the user had open. */
  function dlDirect(url, name) {
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 2000);
  }
  function dlSafeHtml() {
    return '<div class="panel"><h2>' + svg('lock') + t('The office\'s own copy') + '</h2>' +
      '<p class="note">' + t('Two things in this app exist nowhere else: the receipt photos your officers took, and the database. The program itself can be put back from the repository any day; these cannot. Take a copy and keep it somewhere that is not this hosting account - a laptop, a phone, a Drive folder.') + '</p>' +
      '<div id="bkBox"><div class="note">' + t('Loading') + '...</div></div></div>';
  }
  function dlSafeLoad() {
    var box = elById('bkBox'); if (!box) return;
    api('backup_state').then(function (d) {
      state._bk = d;
      var b = elById('bkBox'); if (b) b.innerHTML = dlSafeBody(d);
    }).catch(function (e) {
      var b = elById('bkBox'); if (b) b.innerHTML = errBox(e);
    });
  }
  function bkWhen(s) {
    return s ? t('last taken') + ' ' + esc(String(s).slice(0, 16)) : '<b>' + t('never taken') + '</b>';
  }
  function dlSafeBody(d) {
    var pf = d.proofs || {}, last = d.last || {};
    var months = d.months || [];
    var opts = '<option value="">' + esc(t('Every month') + ' (' + fmt(pf.files || 0) + ' ' + t('photos') + ')') + '</option>' +
      months.map(function (m) {
        return '<option value="' + esc(m.month) + '">' + esc(monthText(m.month) + ' (' + fmt(m.photos) + ')') + '</option>';
      }).join('');
    var rows =
      '<div class="dl-row">' +
      '<div class="dl-what"><b>' + esc(t('Every receipt photo')) + '</b>' +
      '<div class="note">' + esc(fmt(pf.files || 0) + ' ' + t('photos') + ', ' + bytesText(pf.bytes)) +
      ' &middot; ' + bkWhen(last.proofs) + '</div></div>' +
      (months.length > 1 ? '<select class="bkMonth" aria-label="' + esc(t('Month')) + '">' + opts + '</select>' : '') +
      '<button class="btn" data-action="bkProofs">' + svg('download') + ' ZIP</button></div>';
    if (d.mayTakeDb) {
      rows += '<div class="dl-row">' +
        '<div class="dl-what"><b>' + esc(t('The whole database')) + '</b>' +
        '<div class="note">' + esc(fmt(d.tableCount || 0) + ' ' + t('tables') + ', ' + fmt(d.rows || 0) + ' ' + t('rows')) +
        ' &middot; ' + bkWhen(last.db) + '</div></div>' +
        '<button class="btn" data-action="bkDb">' + svg('download') + ' SQL</button></div>';
    }
    return '<div class="dl-list">' + rows + '</div>' +
      '<p class="note" style="margin:10px 0 0">' +
      (d.mayTakeDb
        ? t('The photo archive opens on any computer: one folder per month, then one per officer, each picture named for its agent, with a list of them all. The database copy is plain SQL - "mysql -u user -p database < the file" puts it back into an empty database.')
        : t('The photo archive opens on any computer: one folder per month, then one per officer, each picture named for its agent, with a list of them all. The database copy carries every password in the company, so it is the MD\'s own to take.')) +
      '</p>' +
      '<p class="note" style="margin:6px 0 0">' + t('A copy taken once a month, kept off this hosting account, is the whole habit. Nothing else in this app protects you from losing the account itself.') + '</p>';
  }

  /*
   * ---------------- THE PICTURE REPORTS ----------------
   *
   * The report is built from the month's scorecard, which is loaded once when
   * the tab opens - so the item picker can start from the month's own weights
   * and the comparison knows whether there are two photographs to compare.
   */
  function dlCardLoad() {
    var m = dlMonth();
    if (!(isManager())) { dlPickPaint(); return; }
    api('branch_scorecard', { qs: '&month=' + encodeURIComponent(m), silent: true }).then(function (d) {
      state._dlCard = d;
      /* the boxes start at the month's own weights and follow the month you
       * pick - until somebody actually types one, which is his to keep */
      if (!state._dlW || !state._dlWTouched) {
        state._dlW = {};
        Object.keys(d.weights || {}).forEach(function (k) { state._dlW[k] = Number(d.weights[k]) || 0; });
      }
      dlPickPaint();
    }, function (e) {
      state._dlCard = null;
      var b = elById('dlPick');
      if (b) b.innerHTML = errBox(e);
    });
  }
  function dlPickPaint() {
    var b = elById('dlPick');
    if (b) b.innerHTML = dlPickHtml();
    var n = elById('dlNote');
    if (n) n.innerHTML = dlPicsNote();
  }
  function dlPicsNote() {
    var d = state._dlCard;
    if (!d) return t('Loading this month...');
    var snaps = d.snaps || [];
    var bits = [fmt((d.officers || []).length) + ' ' + t('officers with a branch')];
    if (d.weightsFrom) bits.push(t('weights') + ': ' + esc(d.weightsFrom));
    var dlWs = state._dlW || {};
    if (dlReweighted(d, dlWs)) bits.push('<b>' + t('your own weights') + '</b>');
    bits.push(snaps.length >= 2
      ? t('comparison ready') + ': ' + esc(snaps[0].dayText) + ' ' + t('against') + ' ' + esc(snaps[1].dayText)
      : snaps.length === 1
        ? t('one bank file photographed so far') + ' (' + esc(snaps[0].dayText) + ') - ' + t('the comparison needs two')
        : t('no bank file photographed yet - the comparison starts at the next upload'));
    return bits.join(' &middot; ');
  }
  function dlCols() {
    var box = document.querySelectorAll('.dlCol');
    if (!box.length) return (state._dlCols || SC_DEFAULT).slice();
    var out = [];
    Array.prototype.forEach.call(box, function (c) { if (c.checked) out.push(c.value); });
    return out;
  }
  function dlWeights() {
    var ins = document.querySelectorAll('.dlW');
    /* the comparison hides the boxes: with nothing on screen to read, the
     * weights already chosen stand - they are not all zero */
    if (!ins.length) return state._dlW || {};
    var out = {};
    Array.prototype.forEach.call(ins, function (i) {
      out[i.getAttribute('data-kpi')] = Number(i.value) || 0;
    });
    return out;
  }
  /* did anybody actually change a weight? If not the picture keeps the office's
   * own score, untouched, rather than one this screen recomputed */
  function dlReweighted(d, ws) {
    var off = d.weights || {};
    var keys = Object.keys(ws);
    for (var i = 0; i < keys.length; i++) {
      if ((Number(off[keys[i]]) || 0) !== (Number(ws[keys[i]]) || 0)) return true;
    }
    return false;
  }
  function dlPickHtml() {
    var chosen = state._dlCols || SC_DEFAULT;
    var w = state._dlW || {};
    var cmp = state._dlMode === 'cmp';
    return '<div class="dl-pick">' + SC_ITEMS.map(function (it) {
      var on = chosen.indexOf(it.k) >= 0;
      var nm = t(it.label.join(' '));
      return '<label class="dl-item' + (on ? ' on' : '') + '">' +
        '<input type="checkbox" class="dlCol" value="' + it.k + '"' + (on ? ' checked' : '') +
          ' aria-label="' + esc(t('Put it on the picture') + ': ' + nm) + '">' +
        '<span class="dl-name">' + esc(nm) + '</span>' +
        (it.kpi && !cmp
          ? '<input type="number" class="dlW" data-kpi="' + it.kpi + '" min="0" max="100" step="1" value="' +
            esc(w[it.kpi] == null ? '' : w[it.kpi]) + '" title="' + esc(t('Its weight in the score, %')) +
            '" aria-label="' + esc(nm + ' - ' + t('Its weight in the score, %')) + '"><i class="dl-pc">%</i>'
          : '<i class="note dl-pc">' + t(it.kpi ? 'as signed off' : (it.half ? 'half of the net' : 'not scored')) + '</i>') +
        '</label>';
    }).join('') + '</div>' +
      '<p class="note" style="margin:8px 0 0">' + (cmp
        ? t('A comparison carries the score each file was signed off with, so the weights do not apply to it.')
        : t('The weights start at this month\'s own. Change one and the SCORE column is recomputed for this picture only - nobody\'s real score and no month\'s official weights are touched.')) + '</p>';
  }
  function dlPicsHtml() {
    var mode = state._dlMode === 'cmp' ? 'cmp' : 'now';
    var mgr = isManager();
    return (mgr ? '<div class="panel"><h2>' + svg('chart') + t('BDO performance report') + '</h2>' +
      '<p class="note" id="dlNote">' + dlPicsNote() + '</p>' +
      '<div class="toolbar">' +
      '<div class="field"><label>' + t('Month') + '</label>' +
      '<input id="dlMonth" type="month" value="' + esc(dlMonth()) + '" data-change="dlMonth"></div>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap">' +
      '<button class="role-chip' + (mode === 'now' ? ' active' : '') + '" data-action="dlMode" data-v="now">' +
      t('The report as it stands') + '</button>' +
      '<button class="role-chip' + (mode === 'cmp' ? ' active' : '') + '" data-action="dlMode" data-v="cmp">' +
      t('What moved since the last bank file') + '</button>' +
      '</div></div>' +
      '<div class="sec"><h3>' + t('What goes on the picture') + '</h3>' +
      '<div id="dlPick">' + dlPickHtml() + '</div></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px">' +
      '<button class="btn" data-action="dlPic" data-v="png">' + svg('download') + ' PNG</button>' +
      '<button class="ghost" data-action="dlPic" data-v="pdf">' + svg('download') + ' PDF</button>' +
      (mode === 'now' ? '<button class="ghost" data-action="dlPic" data-v="xlsx">' + svg('download') + ' Excel</button>' : '') +
      '<div class="spacer"></div>' +
      '<button class="ghost" data-action="dlPic" data-v="view">' + svg('eye') + ' ' + t('Show it here first') + '</button>' +
      '</div><div id="dlPrev"></div></div>' : '') +
      (dlTillOk() ? '<div class="panel"><h2>' + svg('dollar') + t('Till performance') + '</h2>' +
      '<p class="note">' + t(tillDay()
        ? 'What each till put in on the bank\'s newest day: who holds it, where it sits, what it moved that day and its share of the day - and the ones that did nothing, in red.'
        : 'Every till in the bank\'s file: who holds it, where it sits, what it has served this month - and the ones that have gone quiet, in red.') + '</p>' +
      '<div class="toolbar">' +
      (mgr ? '' : '<div class="field"><label>' + t('Month') + '</label>' +
        '<input id="dlMonth" type="month" value="' + esc(dlMonth()) + '" data-change="dlMonth"></div>') +
      /* THE SAME TILLS, ONE DAY OR THE WHOLE MONTH. The bank's file carries
       * both figures for every till, so this is a choice of column set and not
       * another report - one panel still answers "how are the tills doing". */
      '<div class="row" style="gap:6px;flex-wrap:wrap">' +
      '<button class="role-chip' + (tillDay() ? '' : ' active') + '" data-action="dlTillWhen" data-v="month">' +
      t('The month so far') + '</button>' +
      '<button class="role-chip' + (tillDay() ? ' active' : '') + '" data-action="dlTillWhen" data-v="day">' +
      t('Yesterday only') + '</button>' +
      '</div></div>' +
      (tillDay()
        ? '<label class="dl-item on" style="max-width:520px;margin-top:10px">' +
          '<input type="checkbox" id="dlTillNames"' + (state._dlTillNames === false ? '' : ' checked') +
          ' data-change="dlTillNames">' +
          '<span class="dl-name">' + t('List every agent each till served') + '</span></label>'
        : '') +
      '<div class="sec"><h3>' + t('Which tills go on the picture') + '</h3>' +
      '<div id="dlTillPick"><div class="note">' + t('Loading') + '...</div></div></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:14px">' +
      '<button class="btn" data-action="dlTill" data-v="png">' + svg('download') + ' PNG</button>' +
      '<button class="ghost" data-action="dlTill" data-v="pdf">' + svg('download') + ' PDF</button>' +
      '<div class="spacer"></div>' +
      '<button class="ghost" data-action="dlTill" data-v="view">' + svg('eye') + ' ' + t('Show it here first') + '</button>' +
      '</div><div id="dlTillPrev"></div></div>' : '');
  }
  function dlShow(boxId, cv, alt) {
    var b = elById(boxId);
    if (!b) return;
    b.innerHTML = '<img class="dl-prev" alt="' + esc(alt) + '" src="' + cv.toDataURL('image/png') + '">';
  }
  function dlPic(kind) {
    var d = state._dlCard;
    if (!d) { toast(t('Still loading this month - try again in a moment'), 'warn'); return; }
    if (!(d.officers || []).length) { toast(t('No BDO holds a branch yet - assign branches first.'), 'warn'); return; }
    var cols = dlCols();
    if (!cols.length) { toast(t('Tick at least one item for the picture'), 'warn'); return; }
    state._dlCols = cols;
    var cv, base;
    if (state._dlMode === 'cmp') {
      cv = scoreComparePng(d, { cols: cols });
      if (!cv) { toast(t('Only one bank file has been photographed - the comparison appears after the next upload'), 'warn'); return; }
      base = 'BDO report - what moved by ' + (d.snaps[0].dayText || d.monthName);
    } else {
      var ws = dlWeights();
      state._dlW = ws;
      if (kind === 'xlsx') {
        /* no library to wait for any more: the app writes the workbook itself */
        xlSave('BDO Performance Report - ' + d.monthName, scorecardXlsx(d));
        toast(t('Report downloaded'), 'ok');
        return;
      }
      cv = scorecardPng(d, { cols: cols, weights: ws, reweighted: dlReweighted(d, ws) });
      base = 'BDO Performance Report - ' + d.monthName;
    }
    dlShow('dlPrev', cv, t('BDO performance report'));
    if (kind === 'view') return;
    if (kind === 'pdf') canvasPdf(cv, base); else canvasPng(cv, base);
  }
  /*
   * ===================== WHICH TILLS, AND WHICH DAY (v2.9) =====================
   *
   * The office does not always want all of them. A picture of forty tills is
   * read by nobody; a picture of the four in one region is taken to a meeting.
   * So the tills are ticked BEFORE the picture is drawn, and the total line is
   * worked out over the ones ticked - a picture whose total did not match its
   * own rows would be worse than no picture at all.
   *
   * Tills are held by the ones switched OFF rather than the ones on, so a till
   * that first appears in tomorrow's file is on the picture by default instead
   * of silently missing from it.
   */
  function tillDay() { return state._dlTillWhen === 'day'; }
  /* the agent list is on unless somebody turns it off */
  function tillNames() { return tillDay() && state._dlTillNames !== false; }
  function dlTillLoad() {
    var box = elById('dlTillPick');
    if (!box) return;
    /* A ROW PER AGENT IS NOT A ROW PER TILL. The names are only worth sending
     * when a picture is going to print them, so the month picture and the
     * workbook never carry them down a phone line. */
    var wantNames = tillDay();
    var key = dlMonth() + '|' + (wantNames ? 'named' : 'plain');
    if (state._dlTills && state._dlTillsKey === key) { dlTillPickPaint(); return; }
    api('till_report', { qs: '&month=' + encodeURIComponent(dlMonth()) + (wantNames ? '&agents=1' : ''), silent: true })
      .then(function (d) {
        state._dlTills = d; state._dlTillsKey = key;
        dlTillPickPaint();
      }, function (e) { state._dlTills = null; state._dlTillsKey = ''; var b = elById('dlTillPick'); if (b) b.innerHTML = errBox(e); });
  }
  function dlTillPickPaint() {
    var b = elById('dlTillPick');
    if (b) b.innerHTML = dlTillPickHtml();
  }
  function tillCountText() {
    var rows = ((state._dlTills || {}).tills) || [];
    var off = state._dlTillOff || {};
    var on = rows.filter(function (o) { return !off[o.pos]; }).length;
    return fmt(on) + ' ' + t('of') + ' ' + fmt(rows.length) + ' ' + t('tills on the picture');
  }
  function dlTillPickHtml() {
    var d = state._dlTills;
    if (!d) return '<div class="note">' + t('Loading') + '...</div>';
    var rows = d.tills || [];
    if (!rows.length) return '<p class="note">' + t('No till in the bank file for this month yet') + '</p>';
    var off = state._dlTillOff || {};
    return '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">' +
      '<button class="ghost mini" data-action="dlTillAll" data-v="1">' + t('All') + '</button>' +
      '<button class="ghost mini" data-action="dlTillAll" data-v="0">' + t('None') + '</button>' +
      '<span class="note" id="dlTillCount" aria-live="polite">' + tillCountText() + '</span>' +
      '</div>' +
      '<div class="dl-pick">' + rows.map(function (o) {
        var isOn = !off[o.pos];
        /* the figure for the day being pictured, so the choice is made with
         * the number in front of him rather than from the till code alone */
        var fig = tillDay()
          ? (o.yVol ? fmt(o.yValue) + ' TZS' + (o.yNew ? ' \u00b7 ' + fmt(o.yNew) + ' ' + t('new') : '')
                    : t('nothing that day'))
          : (o.mVol ? fmt(o.mValue) + ' TZS' : t('quiet this month'));
        var who = o.bdoName || o.bdo || t('NOBODY');
        return '<label class="dl-item' + (isOn ? ' on' : '') + '">' +
          '<input type="checkbox" class="dlTillCol" value="' + esc(o.pos) + '"' + (isOn ? ' checked' : '') +
            ' aria-label="' + esc(t('Put it on the picture') + ': ' + o.pos) + '">' +
          '<span class="dl-name">' + esc(o.pos + (o.label ? ' - ' + o.label : '')) +
          '<i class="note" style="display:block;font-style:normal;font-weight:600">' + esc(who + ' \u00b7 ' + fig) + '</i></span>' +
          '</label>';
      }).join('') + '</div>';
  }
  /* the chosen tills, and a total line that is theirs and not the office's */
  function tillPicked(d) {
    var off = state._dlTillOff || {};
    var rows = (d.tills || []).filter(function (o) { return !off[o.pos]; });
    var tot = { mValue: 0, mVol: 0, agents: 0, outValue: 0, inValue: 0, yValue: 0, yVol: 0, yAgents: 0, yNew: 0 };
    rows.forEach(function (o) {
      Object.keys(tot).forEach(function (k) { tot[k] += Number(o[k]) || 0; });
    });
    /* the idle count is the picture's own business - see tillPng */
    return { month: d.month, monthName: d.monthName, last: d.last, lastText: d.lastText,
             generated: d.generated, tills: rows, totals: tot,
             allTills: (d.tills || []).length,
             /* THE DAY'S WHOLE TOTAL, not the ticked tills' - a share has to
              * mean the same thing whichever tills are on the picture. Measured
              * against the subset, leaving tills off would quietly inflate
              * everybody's percentage, and the picture goes to a meeting. */
             fullDay: Number((d.totals || {}).yValue) || 0 };
  }
  function dlTill(kind) {
    var d = state._dlTills;
    if (!d) { toast(t('Still loading the bank\'s tills - try again in a moment'), 'warn'); return; }
    if (!(d.tills || []).length) { toast(t('No till in the bank file for this month yet'), 'warn'); return; }
    var pick = tillPicked(d);
    if (!pick.tills.length) { toast(t('Tick at least one till for the picture'), 'warn'); return; }
    if (tillDay() && !pick.lastText) { toast(t('No day of the bank\'s file in this month yet'), 'warn'); return; }
    var cv = tillPng(pick, { day: tillDay(), agents: tillNames() });
    if (!cv) {
      var nAg = pick.tills.reduce(function (n, o) { return n + ((o.dayAgents || []).length); }, 0);
      toast(t('Too many for one picture') + ': ' + fmt(nAg) + ' ' + t('agents across') + ' ' +
            fmt(pick.tills.length) + ' ' + t('tills. Pick fewer tills, or turn the agent list off.'), 'warn');
      return;
    }
    var base = tillDay()
      ? 'Till contribution - ' + (pick.lastText || pick.monthName)
      : 'Till performance - ' + pick.monthName;
    dlShow('dlTillPrev', cv, t('Till performance'));
    if (kind === 'view') return;
    if (kind === 'pdf') canvasPdf(cv, base); else canvasPng(cv, base);
  }
  function viewCrdb(v) {
    var mgr = isManager();
    v.innerHTML = '<h1 class="page-title">' + t('CRDB Daily') + '</h1>' +
      '<p class="page-sub">' + (mgr
        ? t('The bank\'s servicing file, every morning: where we stand on float, each till\'s share, each BDO, and who is still not served.')
        : t('The bank\'s own record: your tills, and the agents in your branches it shows as served or not served this month.')) + '</p>' +
      (mgr ? '<div class="panel"><h2>' + svg('upload') + t('Upload today\'s CRDB file') + '</h2>' +
        '<p class="note">' + t('The Excel attached to the bank\'s daily mail (sheets Served Agents and Unserved Agents). The same day again replaces it.') + '</p>' +
        '<div class="field"><label>' + t('Excel file') + '</label><input type="file" id="crdbFile" data-change="crdbPick" accept=".xlsx,.xls"></div>' +
        '<div id="crdbPrev" style="margin-top:8px"></div></div>' : '') +
      '<div id="crdbBox"><div class="note">' + t('Loading') + '...</div></div>';
    crdbLoad(state._crdbMonth || '');
  }
  function crdbLoad(month, then) {
    api('crdb_get', { qs: month ? '&month=' + encodeURIComponent(month) : '' }).then(function (d) {
      state._crdb = d;
      crdbPaint();
      if (then) then(d);
    }).catch(function (e) { var b = elById('crdbBox'); if (b) b.innerHTML = errBox(e); });
  }
  function crdbPaint() {
    var d = state._crdb, box = elById('crdbBox');
    if (!d || !box) return;
    box.innerHTML = crdbHtml(d);
    var sb = elById('crdbSearch');
    if (sb) {
      sb.value = state._crdbQ || '';
      var run = function () {
        var q = sb.value.trim().toLowerCase();
        state._crdbQ = sb.value;
        box.querySelectorAll('tbody tr[data-s]').forEach(function (tr) {
          tr.style.display = !q || tr.getAttribute('data-s').indexOf(q) >= 0 ? '' : 'none';
        });
      };
      sb.addEventListener('input', run);
      if (sb.value) run();
    }
  }
  function crdbHtml(d) {
    if (!(d.months || []).length) {
      return '<div class="panel">' + emptyState('chart', t('No CRDB file yet'),
        d.manager ? t('Upload the Excel from the bank\'s daily mail above.') : t('Your OM has not uploaded the bank\'s daily file yet.')) + '</div>';
    }
    var days = d.days || [], L = days[days.length - 1] || {}, P = days[days.length - 2] || null;
    var chips = d.months.map(function (m) {
      return '<button class="role-chip' + (m.month === d.month ? ' active' : '') + '" data-action="crdbMonth" data-v="' + esc(m.month) + '">' +
        esc(monthText(m.month)) + '</button>';
    }).join('');
    var delta = function (now, before) {
      if (!P) return '';
      var x = now - before;
      return ' &middot; <span class="' + (x >= 0 ? 'crdb-up' : 'crdb-down') + '">' + (x >= 0 ? '+' : '') + crdbMoney(x) + ' ' + t('vs day before') + '</span>';
    };
    var servedPct = crdbPct(L.mAgents, L.mapped);
    var tiles = '<div class="grid cards dash-tiles crdb-tiles" style="margin-bottom:14px">' +
      kpiTile('dollar', t('Yesterday float'), fmt(L.yValue) + ' TZS', null, null,
        fmt(L.yVol) + ' ' + t('txns') + (P ? delta(L.yValue, P.yValue) : '')) +
      kpiTile('chart', t('Month-to-date float'), fmt(L.mValue) + ' TZS', null, null,
        fmt(L.mVol) + ' ' + t('txns') + ' &middot; ' + fmt(days.length) + ' ' + t('days in')) +
      kpiTile('users', t('Served yesterday'), fmt(L.yAgents) + ' / ' + fmt(L.mAgents), L.yAgents, L.mAgents,
        t('agents served yesterday, of those served this month')) +
      kpiTile('check', t('Served this month'), fmt(L.mAgents) + ' / ' + fmt(L.mapped), L.mAgents, L.mapped,
        t('of all agents mapped to us')) +
      kpiTile('alert', t('Not served this month'), fmt(L.unserved), null, null,
        '<span class="crdb-down">' + crdbPct(L.unserved, L.mapped) + '% ' + t('of mapped agents') + '</span>') +
      kpiTile('zap', t('Idle yesterday'), fmt(Math.max(0, L.mAgents - L.yAgents)), null, null,
        t('served this month, nothing yesterday')) +
      '</div>';
    var tab = state._crdbTab || 'yday';
    if (!d.manager && tab === 'tills' && !(d.tills || []).length) tab = 'bdos';
    var newN = (d.branchDay || []).reduce(function (s0, b) { return s0 + b.newCount; }, 0);
    var tabs = [['yday', t('Yesterday by branch') + (newN ? ' (' + newN + ' ' + t('new') + ')' : '')], ['tills', t('Tills') + ' (' + (d.tills || []).length + ')'], ['bdos', d.manager ? t('BDOs') : t('Me')],
      ['served', t('Served') + ' (' + fmt((d.served || []).length) + ')'], ['unserved', t('Not served') + ' (' + fmt((d.unserved || []).length) + ')']]
      .map(function (x) {
        return '<button class="role-chip' + (x[0] === tab ? ' active' : '') + '" data-action="crdbTab" data-v="' + x[0] + '">' + esc(x[1]) + '</button>';
      }).join('');
    var body = tab === 'yday' ? crdbBranchDayHtml(d) : tab === 'tills' ? crdbTillsHtml(d) : tab === 'bdos' ? crdbBdosHtml(d) : tab === 'served' ? crdbServedHtml(d) : crdbUnservedHtml(d);
    return '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">' + chips + '<div class="spacer"></div>' +
      (d.manager ? '<button class="ghost mini" data-action="crdbErase" data-v="' + esc(d.month) + '">' + t('Remove this month') + '</button>' : '') + '</div>' +
      '<p class="note">' + t('As of') + ' <b>' + esc(crdbDayText(d.last)) + '</b>' +
      (d.asOf && d.asOf !== d.last ? ' &middot; ' + t('month lists from') + ' ' + esc(crdbDayText(d.asOf)) : '') +
      ' &middot; ' + fmt(servedPct) + '% ' + t('of mapped agents served') + '</p>' +
      tiles + crdbTrendHtml(days) +
      '<div class="role-chips" style="margin-top:14px">' + tabs + '</div>' + body;
  }
  /*
   * YESTERDAY, BRANCH BY BRANCH (v2.2): agents the bank served, value, txns,
   * and the ones served for the first time this month - beside the month so
   * far for every agent in the branch.
   */
  function crdbBranchDayHtml(d) {
    var B = d.branchDay || [];
    var rows = B.map(function (b) {
      var cov = crdbPct(b.mAgents, b.base);
      var news = b.newAgents.map(function (x) {
        return '<div class="crdb-new"><span class="pill ok">' + t('New') + '</span> ' + esc(x.name || x.acc) + ' <span class="note">' + esc(x.acc) + ' &middot; ' + fmt(x.value) + '</span></div>';
      }).join('');
      return '<tr data-s="' + esc(((b.branch || '') + ' ' + (b.bdoName || '')).toLowerCase()) + '">' +
        '<td class="c-name"><b>' + esc(b.branch || t('Not in our agent list')) + '</b>' + (b.bdoName ? '<div class="note">' + esc(b.bdoName) + '</div>' : '') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Served yesterday')) + '">' + (b.yAgents ? '<b>' + fmt(b.yAgents) + '</b> ' + t('agents') + '<div class="note">' + fmt(b.yVol) + ' ' + t('txns') + '</div>'
          : '<span class="crdb-down">' + t('nobody') + '</span>') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Value yesterday')) + '">' + (b.yValue ? fmt(b.yValue) : '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('New this month')) + '">' + (b.newCount ? '<b class="crdb-up">' + fmt(b.newCount) + '</b>' + news : '<span class="note">' + t('none') + '</span>') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Month so far')) + '">' + (b.base ? fmt(b.mAgents) + ' / ' + fmt(b.base) + ' <span class="tile-pct ' + pctBand(cov) + '">' + cov + '%</span>' : fmt(b.mAgents)) +
          '<div class="note">' + crdbMoney(b.mValue) + ' TZS' + (b.base ? ' &middot; ' + fmt(Math.max(0, b.base - b.mAgents)) + ' ' + t('not served') : '') + '</div></td></tr>';
    }).join('') || '<tr><td colspan="5">' + emptyState('chart', t('Nothing yet'), d.manager ? '' : t('No branch is assigned to you. Ask your OM.')) + '</td></tr>';
    var tot = B.reduce(function (s0, b) { return { a: s0.a + b.yAgents, v: s0.v + b.yValue, n: s0.n + b.newCount }; }, { a: 0, v: 0, n: 0 });
    return '<div class="panel"><h2>' + svg('cal') + t('Yesterday by branch') + ' &middot; ' + esc(crdbDayText(d.last)) + '</h2>' +
      '<p class="note">' + (d.manager ? '' : t('Your branches') + '. ') + fmt(tot.a) + ' ' + t('agents served') + ', ' + fmt(tot.v) + ' TZS, ' +
      '<b class="' + (tot.n ? 'crdb-up' : '') + '">' + fmt(tot.n) + ' ' + t('new this month') + '</b> ' +
      t('(served yesterday for the first time this month). Month so far counts every agent in the branch.') + '</p>' +
      crdbSearchBox(B.length) +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>' + t('Branch') + '</th><th>' + t('Served yesterday') + '</th><th>' + t('Value yesterday') +
      '</th><th>' + t('New this month') + '</th><th>' + t('Month so far') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  /* yesterday's float, day by day: one bar per report day */
  function crdbTrendHtml(days) {
    if (days.length < 2) return '';
    var max = Math.max.apply(null, days.map(function (x) { return x.yValue; })) || 1;
    var bars = days.map(function (x) {
      var h = Math.max(2, Math.round(x.yValue / max * 78));
      return '<div class="crdb-bar" title="' + esc(crdbDayText(x.day) + ': ' + fmt(x.yValue) + ' TZS, ' + x.yVol + ' txns, ' + x.yAgents + ' agents') + '">' +
        '<span class="v">' + crdbMoney(x.yValue) + '</span><i style="height:' + h + '%"></i><span class="d">' + esc(x.day.slice(8)) + '</span></div>';
    }).join('');
    return '<div class="panel"><h2>' + svg('chart') + t('Float served each day') + '</h2><div class="crdb-bars">' + bars + '</div></div>';
  }
  function crdbTillsHtml(d) {
    var T = (d.tills || []).slice().sort(function (a, b) { return b.mValue - a.mValue || (a.pos < b.pos ? -1 : 1); });
    var total = T.reduce(function (s, x) { return s + x.mValue; }, 0);
    var last = d.last;
    var rows = T.map(function (x) {
      var share = crdbPct(x.mValue, total);
      var st = !x.mVol ? '<span class="pill bad">' + t('Dead this month') + '</span>'
        : !x.yVol ? '<span class="pill gold">' + t('Idle yesterday') + '</span>'
        : '<span class="pill ok">' + t('Worked yesterday') + '</span>';
      return '<tr data-s="' + esc((x.pos + ' ' + (x.label || '') + ' ' + (x.bdoName || '') + ' ' + (x.location || '')).toLowerCase()) + '">' +
        '<td class="c-name"><b>' + esc(x.label || x.pos.slice(-3)) + '</b><div class="note">' + esc(x.pos) + '</div></td>' +
        '<td class="c-meta" data-l="' + esc(t('Holder')) + '">' + esc(x.bdoName || '-') + (x.location ? '<div class="note">' + esc(x.location) + '</div>' : '') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Yesterday')) + '">' + (x.yValue ? fmt(x.yValue) + '<div class="note">' + x.yVol + ' ' + t('txns') + ', ' + x.yAgents + ' ' + t('agents') + '</div>' : '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('MTD float')) + '"><b>' + fmt(x.mValue) + '</b><div class="crdb-share"><i style="width:' + Math.min(100, share) + '%"></i></div>' +
          '<div class="note">' + share + '% ' + t('of all') + '</div></td>' +
        '<td class="c-meta" data-l="' + esc(t('Txns / agents')) + '">' + fmt(x.mVol) + ' / ' + fmt(x.agents) + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Out / back')) + '">' + crdbMoney(x.outValue) + ' / ' + crdbMoney(x.inValue) + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Status')) + '">' + st +
          '<div class="note">' + (x.lastDay ? t('last') + ' ' + esc(x.lastDay.slice(5)) + ' &middot; ' : '') + x.activeDays + ' ' + t('days') + '</div></td>' +
        (d.manager ? '<td><button class="ghost mini" data-action="crdbTillEdit" data-v="' + esc(x.pos) + '">' + t('Edit') + '</button></td>' : '') + '</tr>';
    }).join('') || '<tr><td colspan="8">' + emptyState('chart', t('No tills'), d.manager ? t('Tills appear after the first upload.') : t('No till is assigned to you. Ask your OM.')) + '</td></tr>';
    return '<div class="panel"><h2>' + svg('dollar') + t('Each till\'s contribution') + '</h2>' +
      '<p class="note">' + t('Out = float given to agents; back = float agents gave the till. A till with nothing yesterday was idle.') + (last ? '' : '') + '</p>' +
      (d.manager ? '<div class="row" style="margin-bottom:8px"><button class="ghost mini" data-action="crdbTillEdit" data-v="">+ ' + t('Add a till') + '</button></div>' : '') +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>' + t('Till') + '</th><th>' + t('Holder') + '</th><th>' + t('Yesterday') +
      '</th><th>' + t('MTD float') + '</th><th>' + t('Txns / agents') + '</th><th>' + t('Out / back') + '</th><th>' + t('Status') + '</th>' +
      (d.manager ? '<th></th>' : '') + '</tr></thead><tbody>' + rows + '</tbody>' +
      (T.length ? '<tfoot><tr><th>' + t('Total') + '</th><th></th><th>' + fmt(T.reduce(function (s, x) { return s + x.yValue; }, 0)) + '</th><th>' + fmt(total) +
        '</th><th>' + fmt(T.reduce(function (s, x) { return s + x.mVol; }, 0)) + '</th><th></th><th></th>' + (d.manager ? '<th></th>' : '') + '</tr></tfoot>' : '') +
      '</table></div></div>';
  }
  function crdbBdosHtml(d) {
    var B = (d.bdos || []).slice().sort(function (a, b) { return b.tillValue - a.tillValue || b.served - a.served; });
    var rows = B.map(function (b) {
      var all = b.served + b.unserved;
      var cov = crdbPct(b.served, all);
      return '<tr data-s="' + esc((b.name + ' ' + b.bdo + ' ' + b.tills.join(' ')).toLowerCase()) + '">' +
        '<td class="c-name"><b>' + esc(b.name) + '</b><div class="note">' + (b.tills.length ? esc(b.tills.map(function (p) { return p.slice(-3); }).join(', ')) : t('no till')) + '</div></td>' +
        '<td class="c-meta" data-l="' + esc(t('Till float MTD')) + '">' + (b.tills.length ? '<b>' + fmt(b.tillValue) + '</b><div class="note">' + fmt(b.tillVol) + ' ' + t('txns') + ', ' + fmt(b.tillAgents) + ' ' + t('agents') + '</div>' : '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Yesterday')) + '">' + (b.tills.length ? fmt(b.tillYValue) + '<div class="note">' + b.tillYVol + ' ' + t('txns') + '</div>' : '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Branch agents served')) + '">' + (all ? fmt(b.served) + ' / ' + fmt(all) +
          ' <span class="tile-pct ' + pctBand(cov) + '">' + cov + '%</span><div class="note">' + crdbMoney(b.branchValue) + ' TZS</div>' : '<span class="note">' + t('no branch') + '</span>') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Not served')) + '">' + (all ? '<span class="' + (b.unserved ? 'crdb-down' : 'crdb-up') + '">' + fmt(b.unserved) + '</span>' : '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Ticks the bank confirms')) + '">' + (b.ticks ? fmt(b.ticksOk) + ' / ' + fmt(b.ticks) +
          (b.ticks > b.ticksOk ? ' <span class="pill bad">' + fmt(b.ticks - b.ticksOk) + ' ' + t('not in the bank') + '</span>' : ' <span class="pill ok">' + t('all') + '</span>') : '-') + '</td></tr>';
    }).join('') || '<tr><td colspan="6">' + emptyState('users', t('No BDOs'), '') + '</td></tr>';
    return '<div class="panel"><h2>' + svg('users') + t('Each BDO against the bank') + '</h2>' +
      '<p class="note">' + t('Till float: what his tills did. Branch agents: the agents in his branches the bank shows as served this month. Ticks: agents he ticked as served this month that the bank also shows.') + '</p>' +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>' + t('BDO') + '</th><th>' + t('Till float MTD') + '</th><th>' + t('Yesterday') +
      '</th><th>' + t('Branch agents served') + '</th><th>' + t('Not served') + '</th><th>' + t('Ticks the bank confirms') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  function crdbSearchBox(n) {
    return n > 8 ? '<div class="field" style="margin-bottom:10px"><label>' + t('Search') + '</label><input id="crdbSearch" autocomplete="off" placeholder="' +
      esc(t('name, acc, branch, BDO, till...')) + '"></div>' : '';
  }
  function crdbServedHtml(d) {
    var S = d.served || [];
    var rows = S.map(function (a, i) {
      return '<tr data-s="' + esc((a.name + ' ' + a.acc + ' ' + a.branch + ' ' + a.bdoName + ' ' + a.tills).toLowerCase()) + '">' +
        '<td class="c-meta" data-l="No.">' + (i + 1) + '</td>' +
        '<td class="c-name">' + esc(a.name || '-') + (a.isNew ? ' <span class="pill ok">' + t('New yesterday') + '</span>' : '') + '<div class="note">' + esc(a.acc) + '</div></td>' +
        '<td class="c-meta" data-l="branch">' + esc(a.branch || '-') + (a.bdoName ? '<div class="note">' + esc(a.bdoName) + '</div>' : '') +
          (a.id ? '' : '<div class="note">' + t('Not in the agent list') + '</div>') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('MTD float')) + '"><b>' + fmt(a.mValue) + '</b><div class="note">' + a.mVol + ' ' + t('txns') + '</div></td>' +
        '<td class="c-meta" data-l="' + esc(t('Out / back')) + '">' + crdbMoney(a.outValue) + ' / ' + crdbMoney(a.inValue) + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Yesterday')) + '">' + (a.yValue ? '<span class="pill ok">' + fmt(a.yValue) + '</span>' : '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Served mark')) + '">' + (a.creditTo ? esc(a.creditTo) +
          '<div class="note">' + (a.creditBy === 'crdb' ? t('from the bank file') : a.creditBy === 'bdo' ? t('his own tick') : t('from the performance file')) + '</div>'
          : (a.id ? '<span class="note">' + t('next upload') + '</span>' : '-')) + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Tills')) + '">' + esc(a.tills.split(' ').map(function (p) { return p.slice(-3); }).join(', ')) + '</td>' +
        '<td class="c-meta" data-l="phone">' + (a.phone ? telHtml(a.phone) : '-') + '</td></tr>';
    }).join('') || '<tr><td colspan="9">' + emptyState('users', t('Nobody yet'), d.manager ? '' : t('No agent in your branches is served yet this month.')) + '</td></tr>';
    return '<div class="panel"><h2>' + svg('check') + t('Served this month, by the bank') + ' (' + fmt(S.length) + ')</h2>' +
      (!d.manager ? '<p class="note">' + t('Your branches') + ': ' + esc((d.branches || []).join(', ') || '-') + '</p>' : '') +
      crdbSearchBox(S.length) +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>No.</th><th>' + t('Agent') + '</th><th>' + t('Branch') + '</th><th>' + t('MTD float') +
      '</th><th>' + t('Out / back') + '</th><th>' + t('Yesterday') + '</th><th>' + t('Served mark') + '</th><th>' + t('Tills') + '</th><th>' + t('Phone') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  function crdbUnservedHtml(d) {
    var U = d.unserved || [];
    var wrong = U.filter(function (a) { return a.tickedBy; }).length;
    var rows = U.map(function (a, i) {
      return '<tr data-s="' + esc((a.name + ' ' + a.acc + ' ' + a.branch + ' ' + a.bdoName).toLowerCase()) + '"' + (a.tickedBy ? ' class="crdb-wrong"' : '') + '>' +
        '<td class="c-meta" data-l="No.">' + (i + 1) + '</td>' +
        '<td class="c-name">' + esc(a.name || '-') + '<div class="note">' + esc(a.acc) + '</div></td>' +
        '<td class="c-meta" data-l="branch">' + esc(a.branch || '-') + (a.bdoName ? '<div class="note">' + esc(a.bdoName) + '</div>' : '') + '</td>' +
        '<td class="c-meta" data-l="phone">' + (a.phone ? telHtml(a.phone) : '-') + '</td>' +
        '<td class="c-meta" data-l="location">' + (a.id ? locCellHtml({ id: a.id, name: a.name, physical_location: a.location }) : '<span class="note">' + t('Not in the agent list') + '</span>') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Last served by the bank')) + '">' + (a.lastDay ? esc(crdbDayText(a.lastDay)) : '<span class="note">' + t('not in our files') + '</span>') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('BDO tick')) + '">' + (a.tickedBy ? '<span class="pill bad">' + t('Ticked by') + ' ' + esc(a.tickedByName) + '</span><div class="note">' + t('bank shows nothing') + '</div>' : '-') + '</td></tr>';
    }).join('') || '<tr><td colspan="7">' + emptyState('check', t('Nobody here'), t('Every agent is served this month.')) + '</td></tr>';
    return '<div class="panel"><h2>' + svg('alert') + t('Not served this month, by the bank') + ' (' + fmt(U.length) + ')</h2>' +
      '<p class="note">' + t('Serve these first.') + (wrong ? ' <span class="crdb-down">' + fmt(wrong) + ' ' + t('of them are ticked as served by a BDO, but the bank shows no transaction.') + '</span>' : '') +
      (!d.manager ? ' ' + t('Your branches') + ': ' + esc((d.branches || []).join(', ') || '-') : '') + '</p>' +
      (d.notInList ? '<p class="note">' + fmt(d.notInList) + ' ' + t('agents in the bank\'s file are not in our agent list, so they have no branch or BDO yet.') + '</p>' : '') +
      crdbSearchBox(U.length) +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>No.</th><th>' + t('Agent') + '</th><th>' + t('Branch') + '</th><th>' + t('Phone') +
      '</th><th>' + t('Location') + '</th><th>' + t('Last served by the bank') + '</th><th>' + t('BDO tick') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  function crdbTillModal(pos) {
    var d = state._crdb || {};
    var x = (d.tills || []).filter(function (r) { return r.pos === pos; })[0] || { pos: '', label: '', bdo: '', location: '' };
    var opts = '<option value="">' + t('Nobody') + '</option>' + (d.bdoChoices || []).map(function (b) {
      return '<option value="' + esc(b.username) + '"' + (b.username === x.bdo ? ' selected' : '') + '>' + esc(b.name) + '</option>';
    }).join('');
    openModal('<h2>' + svg('dollar') + ' ' + (pos ? t('Till') + ' ' + esc(pos) : t('Add a till')) + '</h2>' +
      (pos ? '' : '<div class="field"><label>' + t('POS number') + '</label><input id="ctPos" placeholder="01J7419652906"></div>') +
      '<div class="field"><label>' + t('Short name') + '</label><input id="ctLabel" value="' + esc(x.label || '') + '" placeholder="' + esc(t('e.g. Till 05 - Kilombero')) + '"></div>' +
      '<div class="field"><label>' + t('Held by (BDO)') + '</label><select id="ctBdo">' + opts + '</select></div>' +
      '<div class="field"><label>' + t('Where it sits') + '</label><input id="ctLoc" value="' + esc(x.location || '') + '"></div>' +
      '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px">' +
      (pos ? '<button class="ghost" data-action="crdbTillRemove" data-v="' + esc(pos) + '">' + t('Remove') + '</button><div class="spacer"></div>' : '') +
      '<button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="btn" data-action="crdbTillSave" data-v="' + esc(pos) + '">' + t('Save') + '</button></div>');
  }
  function crdbTillSave(pos, remove) {
    pos = pos || ((elById('ctPos') || {}).value || '').trim();
    if (!pos) { toast(t('Type the POS number'), 'warn'); return; }
    if (remove && !window.confirm(t('Remove till') + ' ' + pos + '? ' + t('It comes back if a later file shows it working.'))) return;
    var body = remove ? { pos: pos, remove: true } : { pos: pos, label: elById('ctLabel').value, bdo: elById('ctBdo').value, location: elById('ctLoc').value };
    api('crdb_till_set', { body: body }).then(function () { closeModal(); toast(t('Saved'), 'ok'); crdbLoad((state._crdb || {}).month || ''); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /*
   * A ZIP FILE, WRITTEN HERE (v2.4). Stored, not compressed - an .xlsx is
   * already a compressed file, so squeezing it again gains nothing - which
   * keeps this to headers and a CRC. Names are UTF-8 (flag bit 11) and may
   * hold folders ("Juma K/Juma K - Served.xlsx").
   */
  var CRC_T = null;
  function crc32(u8) {
    if (!CRC_T) {
      CRC_T = new Uint32Array(256);
      for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) crc = CRC_T[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  /* The same zip, with the parts deflated where the browser can deflate them.
   * f.data is the plain bytes (the crc and the size are its own), f.comp the
   * deflated ones; a part with no comp goes in stored. */
  function zipWrite(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0, now = new Date();
    var dTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var dDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    files.forEach(function (f) {
      var name = enc.encode(f.name), raw = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
      var comp = f.comp && f.comp.length < raw.length ? f.comp : null;
      var body = comp || raw, method = comp ? 8 : 0, crc = crc32(raw);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
      h.setUint16(8, method, true);
      h.setUint16(10, dTime, true); h.setUint16(12, dDate, true); h.setUint32(14, crc, true);
      h.setUint32(18, body.length, true); h.setUint32(22, raw.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, body);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true);
      c.setUint16(8, 0x0800, true); c.setUint16(10, method, true);
      c.setUint16(12, dTime, true); c.setUint16(14, dDate, true); c.setUint32(16, crc, true);
      c.setUint32(20, body.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, name.length, true);
      c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + body.length;
    });
    var cSize = central.reduce(function (s, p) { return s + p.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, cSize, true); e.setUint32(16, off, true);
    var all = parts.concat(central, [new Uint8Array(e.buffer)]);
    var out = new Uint8Array(all.reduce(function (s, p) { return s + p.length; }, 0)), at = 0;
    all.forEach(function (p) { out.set(p, at); at += p.length; });
    return out;
  }
  /* the plain, stored zip - what the BDO folders have always been */
  function zipStore(files) { return zipWrite(files); }

  /* a file name Windows will take: no \ / : * ? " < > | */
  function safeName(s) { return String(s || '').replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 60) || 'file'; }
  /* ================= THE WORKBOOK WRITER (v2.6) =========================
   *
   * Every file this app sends out used to come from SheetJS, whose free build
   * writes values and nothing else: no fill, no font, no border, no frozen
   * pane. So every workbook arrived as naked grey rows that somebody then had
   * to dress by hand before it could be sent to the bank or to an officer.
   *
   * An .xlsx is a zip of XML, and the zip writer is already here for the BDO
   * folders. So this writes the XML itself - header band, borders, banded
   * rows, column widths, number formats, frozen panes, a filter on the header
   * and real formulas - and every download in the app goes out dressed.
   */
  var XLC = {
    head: 'FF1F3A5F',     /* the header band - the navy of the picture reports */
    band: 'FFF3F6FA',     /* every other row, so the eye keeps its line */
    red: 'FFC00000', purple: 'FF7030A0', grey: 'FF7F7F7F', green: 'FF2E7D32',
    redBg: 'FFFBE3E3', purpleBg: 'FFECE1F7', greyBg: 'FFF2F2F2', greenBg: 'FFE2F0D9',
    sect: 'FFE8EDF5'      /* a heading inside the table */
  };
  function xlEsc(v) {
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      /* a control character is not legal in XML and kills the whole file */
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }
  function xlCol(n) {                       /* 1 -> A, 27 -> AA */
    var s = '';
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - 1 - m) / 26; }
    return s;
  }
  /* 2026-12-10 -> the number Excel keeps dates in (days since 1899-12-30) */
  function xlSerial(v) {
    var d = v instanceof Date ? v : new Date(String(v) + 'T00:00:00');
    if (isNaN(d)) return null;
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86400000);
  }
  function xlIsDate(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v); }

  /* The style book. Every cell asks for what it wants - a format, a colour, a
   * fill - and gets back one number; the book writes itself at the end. */
  function xlStyles() {
    var fmts = [], fonts = [], fills = ['none', 'gray125'], xfs = [], seen = {};
    function idx(list, key) { var i = list.indexOf(key); if (i < 0) { list.push(key); i = list.length - 1; } return i; }
    return {
      /* o: { fmt, bold, color, fill, align ('c'|'l'|'r'), wrap, size } */
      id: function (o) {
        o = o || {};
        var key = JSON.stringify([o.fmt || '', !!o.bold, o.color || '', o.fill || '', o.align || '', !!o.wrap, o.size || 10]);
        if (seen[key] !== undefined) return seen[key];
        var numFmt = o.fmt ? 164 + idx(fmts, o.fmt) : 0;
        var font = idx(fonts, JSON.stringify([o.size || 10, !!o.bold, o.color || '']));
        var fill = o.fill ? idx(fills, o.fill) : 0;
        xfs.push({ numFmt: numFmt, font: font, fill: fill, align: o.align || '', wrap: !!o.wrap });
        /* cellXfs opens with a plain default at 0, so this one is at length */
        return (seen[key] = xfs.length);
      },
      xml: function () {
        var out = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
        out += '<numFmts count="' + fmts.length + '">' + fmts.map(function (f, i) {
          return '<numFmt numFmtId="' + (164 + i) + '" formatCode="' + xlEsc(f) + '"/>';
        }).join('') + '</numFmts>';
        out += '<fonts count="' + (fonts.length + 1) + '"><font><sz val="10"/><name val="Calibri"/></font>' +
          fonts.map(function (f) {
            var p = JSON.parse(f);
            return '<font><sz val="' + p[0] + '"/>' + (p[1] ? '<b/>' : '') +
              (p[2] ? '<color rgb="' + p[2] + '"/>' : '') + '<name val="Calibri"/></font>';
          }).join('') + '</fonts>';
        out += '<fills count="' + fills.length + '">' + fills.map(function (f) {
          return f === 'none' ? '<fill><patternFill patternType="none"/></fill>'
            : f === 'gray125' ? '<fill><patternFill patternType="gray125"/></fill>'
              : '<fill><patternFill patternType="solid"><fgColor rgb="' + f + '"/><bgColor indexed="64"/></patternFill></fill>';
        }).join('') + '</fills>';
        /* 0 = no border, 1 = thin all round: every cell of every sheet */
        out += '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
          '<border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>';
        out += '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>';
        out += '<cellXfs count="' + (xfs.length + 1) + '"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
          xfs.map(function (x) {
            var al = x.align === 'c' ? 'center' : x.align === 'r' ? 'right' : x.align === 'l' ? 'left' : '';
            return '<xf numFmtId="' + x.numFmt + '" fontId="' + (x.font + 1) + '" fillId="' + x.fill + '" borderId="1" xfId="0"' +
              ' applyBorder="1" applyFont="1"' + (x.numFmt ? ' applyNumberFormat="1"' : '') +
              (x.fill ? ' applyFill="1"' : '') + ((al || x.wrap) ? ' applyAlignment="1"' : '') + '>' +
              ((al || x.wrap)
                ? '<alignment' + (al ? ' horizontal="' + al + '"' : '') + ' vertical="center"' +
                  (x.wrap ? ' wrapText="1"' : '') + '/>'
                : '') + '</xf>';
          }).join('') + '</cellXfs>';
        out += '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
        return out;
      }
    };
  }

  /* one sheet of a workbook
   * spec = { name, title, sub, cols:[{h,w,fmt,align,type}], rows:[[...]],
   *          band, freeze (columns kept on screen), rowFill(row,i),
   *          cellStyle(colIndex, value, row, i) -> style object or null,
   *          bar (1-based column to draw a data bar down) }                */
  function xlSheetXml(spec, sty) {
    var cols = spec.cols || [], rows = spec.rows || [], nC = cols.length;
    var top = [];                                   /* the lines above the header */
    if (spec.title) top.push(spec.title);
    if (spec.sub) top.push(spec.sub);
    /* pre: a small block of its own above the table - the score breakdown the
     * performance report carries. notes: the lines under it that say where a
     * figure came from. */
    var pre = spec.pre || [], notes = spec.notes || [];
    var headRow = top.length + pre.length + (pre.length ? 1 : 0) + 1;
    var firstData = headRow + 1, lastRow = headRow + rows.length;
    var sHead = sty.id({ bold: true, color: 'FFFFFFFF', fill: XLC.head, align: 'c', wrap: true });
    var sTitle = sty.id({ bold: true, size: 13, color: XLC.head });
    var sSub = sty.id({ size: 9, color: 'FF7F7F7F' });
    /* a heading inside the table - the band titles the old sheets carried */
    var sSect = sty.id({ bold: true, size: 11, color: XLC.head, fill: XLC.sect });
    var merges = [];
    var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<dimension ref="A1:' + xlCol(Math.max(nC, 1)) +
      Math.max(lastRow + (notes.length ? notes.length + 1 : 0), 1) + '"/>';
    /* the header row and the first columns stay on screen while he scrolls */
    var fz = Math.min(spec.freeze === undefined ? 0 : spec.freeze, Math.max(nC - 1, 0));
    xml += '<sheetViews><sheetView workbookViewId="0">' +
      '<pane' + (fz ? ' xSplit="' + fz + '"' : '') + ' ySplit="' + headRow + '" topLeftCell="' +
      xlCol(fz + 1) + firstData + '" activePane="bottomRight" state="frozen"/>' +
      '<selection pane="bottomRight" activeCell="' + xlCol(fz + 1) + firstData + '" sqref="' + xlCol(fz + 1) + firstData + '"/>' +
      '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>';
    if (nC) {
      xml += '<cols>' + cols.map(function (c, i) {
        return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.w || 14) + '" customWidth="1"/>';
      }).join('') + '</cols>';
    }
    xml += '<sheetData>';
    top.forEach(function (line, i) {
      if (nC > 1) merges.push('A' + (i + 1) + ':' + xlCol(nC) + (i + 1));
      xml += '<row r="' + (i + 1) + '" ht="' + (i ? 14 : 20) + '" customHeight="1">' +
        '<c r="A' + (i + 1) + '" s="' + (i ? sSub : sTitle) + '" t="inlineStr"><is><t xml:space="preserve">' +
        xlEsc(line) + '</t></is></c></row>';
    });
    pre.forEach(function (p, i) {
      var r = top.length + i + 1, cells = '';
      var st = { bold: !!p.bold, fill: p.fill || '', align: p.align || '' };
      (p.cells || []).forEach(function (v, ci) {
        var cst = { bold: st.bold, fill: st.fill, align: ci ? 'c' : st.align,
                    fmt: (p.fmts && p.fmts[ci]) || '' };
        var ref = xlCol(ci + 1) + r;
        if (v === null || v === undefined || v === '') { cells += '<c r="' + ref + '" s="' + sty.id(cst) + '"/>'; return; }
        if (typeof v === 'number' && isFinite(v)) {
          cells += '<c r="' + ref + '" s="' + sty.id(cst) + '"><v>' + v + '</v></c>';
          return;
        }
        cells += '<c r="' + ref + '" s="' + sty.id(cst) + '" t="inlineStr"><is><t xml:space="preserve">' +
          xlEsc(v) + '</t></is></c>';
      });
      xml += '<row r="' + r + '">' + cells + '</row>';
    });
    if (pre.length) xml += '<row r="' + (headRow - 1) + '"/>';     /* a line of air */
    xml += '<row r="' + headRow + '" ht="' + (spec.headHt || 30) + '" customHeight="1">' + cols.map(function (c, i) {
      return '<c r="' + xlCol(i + 1) + headRow + '" s="' + sHead + '" t="inlineStr"><is><t xml:space="preserve">' +
        xlEsc(c.h === undefined ? '' : c.h) + '</t></is></c>';
    }).join('') + '</row>';
    rows.forEach(function (row, ri) {
      var fill = spec.rowFill ? spec.rowFill(row, ri) : '';
      if (!fill && spec.band && ri % 2 === 1) fill = XLC.band;
      var r = firstData + ri, cells = '';
      /* a line with nothing but a title in the first column is a heading in
       * the middle of the table, not a row of figures */
      if (spec.sections && nC > 1 && row[0] !== '' && row[0] !== undefined && row[0] !== null &&
          row.slice(1).every(function (v) { return v === '' || v === undefined || v === null; })) {
        merges.push('A' + r + ':' + xlCol(nC) + r);
        xml += '<row r="' + r + '" ht="20" customHeight="1">';
        for (var si = 0; si < nC; si++) {
          xml += '<c r="' + xlCol(si + 1) + r + '" s="' + sSect + '"' +
            (si ? '/>' : ' t="inlineStr"><is><t xml:space="preserve">' + xlEsc(row[0]) + '</t></is></c>');
        }
        xml += '</row>';
        return;
      }
      for (var i = 0; i < nC; i++) {
        var c = cols[i], v = row[i], ref = xlCol(i + 1) + r;
        var over = spec.cellStyle ? spec.cellStyle(i, v, row, ri) : null;
        var st = { fmt: c.fmt || '', align: c.align || '', fill: fill };
        if (over) { for (var k in over) if (over.hasOwnProperty(k)) st[k] = over[k]; }
        /* a formula: written as the formula, so the sheet stays alive when
         * somebody edits a number in it */
        if (typeof v === 'string' && v.charAt(0) === '=') {
          cells += '<c r="' + ref + '" s="' + sty.id(st) + '"><f>' + xlEsc(v.slice(1).replace(/\{r\}/g, r)) + '</f></c>';
          continue;
        }
        if (v === null || v === undefined || v === '') { cells += '<c r="' + ref + '" s="' + sty.id(st) + '"/>'; continue; }
        if (c.type === 'date' || (c.type !== 'text' && xlIsDate(v))) {
          var sn = xlSerial(v);
          if (sn !== null) {
            if (!st.fmt) st.fmt = 'dd\\-mmm\\-yyyy';
            if (!st.align) st.align = 'c';
            cells += '<c r="' + ref + '" s="' + sty.id(st) + '"><v>' + sn + '</v></c>';
            continue;
          }
        }
        if (typeof v === 'number' && isFinite(v)) {
          cells += '<c r="' + ref + '" s="' + sty.id(st) + '"><v>' + v + '</v></c>';
          continue;
        }
        cells += '<c r="' + ref + '" s="' + sty.id(st) + '" t="inlineStr"><is><t xml:space="preserve">' +
          xlEsc(v) + '</t></is></c>';
      }
      xml += '<row r="' + r + '">' + cells + '</row>';
    });
    notes.forEach(function (line, i) {
      var r = lastRow + 2 + i;
      if (nC > 1) merges.push('A' + r + ':' + xlCol(nC) + r);
      xml += '<row r="' + r + '" ht="14" customHeight="1"><c r="A' + r + '" s="' + sSub + '" t="inlineStr">' +
        '<is><t xml:space="preserve">' + xlEsc(line) + '</t></is></c></row>';
    });
    xml += '</sheetData>';
    if (nC && rows.length) {
      xml += '<autoFilter ref="A' + headRow + ':' + xlCol(nC) + lastRow + '"/>';
    }
    if (merges.length) {
      xml += '<mergeCells count="' + merges.length + '">' +
        merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>';
    }
    if (spec.bar && rows.length) {
      var bc = xlCol(spec.bar);
      xml += '<conditionalFormatting sqref="' + bc + firstData + ':' + bc + lastRow + '">' +
        '<cfRule type="dataBar" priority="1"><dataBar><cfvo type="min"/><cfvo type="max"/>' +
        '<color rgb="FF638EC6"/></dataBar></cfRule></conditionalFormatting>';
    }
    xml += '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
      '<pageSetup orientation="landscape" fitToWidth="1" paperSize="9"/></worksheet>';
    return xml;
  }

  /* the whole workbook: the parts an .xlsx must have, zipped */
  function xlBookBytes(sheets) {
    var sty = xlStyles(), used = {};
    var names = sheets.map(function (s, i) {
      var n = String(s.name || ('Sheet' + (i + 1))).replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 28) || ('Sheet' + (i + 1));
      var base = n, k = 2;
      while (used[n.toLowerCase()]) n = base.slice(0, 25) + ' ' + (k++);
      used[n.toLowerCase()] = true;
      return n;
    });
    var bodies = sheets.map(function (s) { return xlSheetXml(s, sty); });   /* styles collect as we go */
    var files = [
      { name: '[Content_Types].xml', text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        sheets.map(function (s, i) {
          return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
        }).join('') +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>' },
      { name: '_rels/.rels', text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>' },
      { name: 'xl/workbook.xml', text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"' +
        ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        names.map(function (n, i) {
          return '<sheet name="' + xlEsc(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
        }).join('') + '</sheets><calcPr calcId="0" fullCalcOnLoad="1"/></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', text:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheets.map(function (s, i) {
          return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
        }).join('') +
        '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>' }
    ];
    bodies.forEach(function (b, i) { files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', text: b }); });
    files.push({ name: 'xl/styles.xml', text: sty.xml() });          /* last: it knows everything now */
    var enc = new TextEncoder();
    return files.map(function (f) { return { name: f.name, data: enc.encode(f.text) }; });
  }
  /* A workbook can be a few megabytes of XML. Where the browser can deflate
   * (every phone since 2023) it goes out a fifth of the size; where it cannot,
   * it goes out stored, which Excel opens just the same. */
  function xlBook(sheets) {
    var files = xlBookBytes(sheets);
    if (typeof CompressionStream !== 'function' || typeof Response !== 'function') {
      return Promise.resolve(zipStore(files));
    }
    return Promise.all(files.map(function (f) {
      return new Response(new Blob([f.data]).stream().pipeThrough(new CompressionStream('deflate-raw')))
        .arrayBuffer().then(function (b) { return { name: f.name, data: f.data, comp: new Uint8Array(b) }; });
    })).then(function (list) { return zipWrite(list); })
      .catch(function () { return zipStore(files); });
  }
  /* save it, with the spinner on while it is built */
  function xlSave(fileName, sheets) {
    netStart();
    return xlBook(sheets).then(function (bytes) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      a.download = safeName(fileName) + '.xlsx';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      netEnd();
    }).catch(function (e) { netEnd(); toast(t('Could not build that file') + ': ' + e.message, 'err'); });
  }
  /*
   * THE SHORT WAY IN. Hand it what the old code handed SheetJS - an array of
   * plain objects - and it reads the columns off the first one, measures each
   * one against its own contents, and decides what is a number, what is a date
   * and what is words. Every workbook in the app comes out of here, so they
   * all look like one house.
   */
  function xlAuto(name, data, opts) {
    opts = opts || {};
    var keys = [];
    (data || []).forEach(function (r) {
      Object.keys(r).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    });
    var cols = keys.map(function (k) {
      var wide = String(k).length, num = 0, nonEmpty = 0, dates = 0;
      (data || []).forEach(function (r) {
        var v = r[k];
        if (v === null || v === undefined || v === '') return;
        nonEmpty++;
        if (typeof v === 'number') num++;
        else if (xlIsDate(v)) dates++;
        wide = Math.max(wide, String(v).length);
      });
      var allNum = nonEmpty > 0 && num === nonEmpty, allDate = nonEmpty > 0 && dates === nonEmpty;
      return {
        h: k, w: Math.max(7, Math.min(wide + 3, 42)),
        align: (allNum || allDate || wide <= 12) ? 'c' : '',
        fmt: allNum ? '#,##0' : '',
        type: allDate ? 'date' : ''
      };
    });
    (opts.cols || []).forEach(function (o) {                 /* a named column can say its own mind */
      cols.forEach(function (c) { if (c.h === o.h) { for (var k in o) if (o.hasOwnProperty(k)) c[k] = o[k]; } });
    });
    return {
      name: name, title: opts.title || '', sub: opts.sub || '', cols: cols,
      rows: (data || []).map(function (r) { return keys.map(function (k) { return r[k]; }); }),
      band: opts.band !== false, freeze: opts.freeze === undefined ? Math.min(3, cols.length - 1) : opts.freeze,
      bar: opts.bar || 0, rowFill: opts.rowFill || null, cellStyle: opts.cellStyle || null
    };
  }
  /*
   * THE OTHER WAY IN: a sheet already written as rows of cells, the way the
   * older reports build them - a few title lines, one header row, then the
   * body, with the widths they were written with. It finds the header (the
   * first line that fills more than one column), lifts the titles off the
   * top, and dresses the rest like everything else.
   */
  function xlFromAoa(name, aoa, widths, opts) {
    opts = opts || {};
    aoa = (aoa || []).map(function (r) { return r || []; });
    var hi = -1;
    for (var i = 0; i < aoa.length; i++) {
      var filled = aoa[i].filter(function (c) { return c !== '' && c !== null && c !== undefined; }).length;
      if (filled > 1) { hi = i; break; }
    }
    if (hi < 0) hi = 0;
    var head = aoa[hi] || [];
    var body = aoa.slice(hi + 1).filter(function (r) { return r.length > 0; });
    var tops = aoa.slice(0, hi).map(function (r) { return r[0] === undefined || r[0] === null ? '' : String(r[0]); })
      .filter(function (x) { return x !== ''; });
    /* the second line is the one that says what this sheet IS - the first is
     * the company on every sheet we make */
    var title = tops.length > 1 ? tops[1] : (tops[0] || '');
    var sub = tops.filter(function (x) { return x !== title; }).join('   \u00b7   ');
    var cols = head.map(function (h, i) {
      var w = 0, num = 0, nonEmpty = 0, dates = 0, wide = String(h === undefined ? '' : h).length;
      if (widths && widths[i]) w = widths[i].wch || widths[i].width || widths[i];
      body.forEach(function (r) {
        var v = r[i];
        if (v === null || v === undefined || v === '') return;
        nonEmpty++;
        if (typeof v === 'number') num++; else if (xlIsDate(v)) dates++;
        wide = Math.max(wide, String(v).length);
      });
      var allNum = nonEmpty > 0 && num === nonEmpty, allDate = nonEmpty > 0 && dates === nonEmpty;
      return {
        h: h === undefined || h === null ? '' : h,
        w: w || Math.max(7, Math.min(wide + 3, 42)),
        align: (allNum || allDate || wide <= 12) ? 'c' : '',
        fmt: allNum ? '#,##0' : '', type: allDate ? 'date' : ''
      };
    });
    (opts.cols || []).forEach(function (o) {
      cols.forEach(function (c) { if (c.h === o.h) { for (var k in o) if (o.hasOwnProperty(k)) c[k] = o[k]; } });
    });
    return {
      name: name, title: opts.title === undefined ? title : opts.title,
      sub: opts.sub === undefined ? sub : opts.sub, cols: cols, rows: body,
      band: opts.band !== false, freeze: opts.freeze === undefined ? Math.min(3, Math.max(cols.length - 1, 0)) : opts.freeze,
      bar: opts.bar || 0, rowFill: opts.rowFill || null, cellStyle: opts.cellStyle || null,
      sections: opts.sections !== false
    };
  }
  /* one sheet, the old one-liner: xlOne('Unserved', rows, 'Unserved agents - December 2026') */
  function xlOne(sheetName, data, fileName, opts) {
    return xlSave(fileName, [xlAuto(sheetName, data, opts)]);
  }

  /* ---------------- the two office workbooks (v2.6) ---------------- */
  /* the colours the office already uses for these categories */
  var INACT_CAT = {
    'STILL INACTIVE': { bg: XLC.redBg, ink: XLC.red },
    'TURNED INACTIVE': { bg: XLC.greenBg, ink: XLC.green },
    'AT RISK': { bg: XLC.purpleBg, ink: XLC.purple },
    'NO RECORD': { bg: XLC.greyBg, ink: XLC.grey }
  };
  function inactiveCols(prevLabel) {
    return [
      { h: 'SN', w: 6, align: 'c' },
      { h: 'AGENT ACC', w: 16, align: 'c', type: 'text' },
      { h: 'AGENT NAME', w: 34 },
      { h: 'MOBILE', w: 14, align: 'c', type: 'text' },
      { h: 'BRANCH', w: 15.3, align: 'c' },
      { h: 'BDO', w: 20, align: 'c' },
      { h: prevLabel || 'LAST MONTH STATUS', w: 11, align: 'c' },
      { h: 'LAST TNX DATE', w: 13, align: 'c', type: 'date' },
      { h: 'DAYS WITHOUT TNX', w: 13, align: 'c' },
      { h: 'CATEGORY', w: 17, align: 'c' },
      { h: 'SERVED', w: 13, align: 'c' },
      { h: 'VISITED', w: 13, align: 'c' }
    ];
  }
  function inactiveRows(list) {
    return list.map(function (r, i) {
      /* a dash where nothing is known, never a blank and never a zero - the
       * office writes it that way and a blank reads as an oversight */
      return [i + 1, r.acc, r.name, r.phone || '-', r.branch || '-', r.bdoName, r.prevStatus || '-',
              r.lastTxn || '-', r.days === null || r.days === undefined ? '-' : r.days, r.category,
              r.served ? 'SERVED' : 'NOT SERVED', r.visited ? 'VISITED' : 'NOT VISITED'];
    });
  }
  function inactiveSheet(name, list, prevLabel) {
    return {
      name: name, cols: inactiveCols(prevLabel), rows: inactiveRows(list), freeze: 3, headHt: 34,
      rowFill: function (row) { return (INACT_CAT[row[9]] || {}).bg || ''; },
      cellStyle: function (i, v) {
        if (i === 9 && INACT_CAT[v]) return { fill: INACT_CAT[v].ink, color: 'FFFFFFFF', bold: true };
        if (i === 10 || i === 11) return { color: String(v).indexOf('NOT ') === 0 ? XLC.red : XLC.green, bold: true };
        return null;
      }
    };
  }
  function inactiveXlsx(d) {
    var rows = d.rows || [];
    if (!rows.length) { toast(t('Nothing to download'), 'warn'); return; }
    /* the whole list first, then a sheet each officer can be sent on its own */
    var sheets = [inactiveSheet('Inactive Agents', rows, d.prevLabel)];
    var by = {}, order = [];
    rows.forEach(function (r) {
      var k = r.bdoName || 'UN-ALLOCATED';
      if (!by[k]) { by[k] = []; order.push(k); }
      by[k].push(r);
    });
    order.sort(function (a, b) {
      if ((a === 'UN-ALLOCATED') !== (b === 'UN-ALLOCATED')) return a === 'UN-ALLOCATED' ? 1 : -1;
      return by[b].length - by[a].length;
    });
    order.forEach(function (k) { sheets.push(inactiveSheet(k, by[k], d.prevLabel)); });
    xlSave('Inactive and At-Risk Agents by BDO - ' + shortMonth(d.month), sheets);
  }
  function accelXlsx(d) {
    var rows = d.rows || [];
    if (!rows.length) { toast(t('No withdraw targets yet this month'), 'warn'); return; }
    xlSave('Agent Withdraw Progress by BDO - ' + shortMonth(d.month), [{
      name: 'Agent List',
      cols: [
        { h: 'SN', w: 6, align: 'c' },
        { h: 'AGENT ACC', w: 16, align: 'c', type: 'text' },
        { h: 'AGENT NAME', w: 38 },
        { h: 'BRANCH', w: 14, align: 'c' },
        { h: 'BDO', w: 20, align: 'c' },
        { h: 'TNX GIVEN', w: 11, align: 'c', fmt: '#,##0' },
        { h: 'TNX ACHIEVED', w: 13, align: 'c', fmt: '#,##0' },
        { h: 'TNX REMAINED', w: 13, align: 'c', fmt: '#,##0' },
        { h: 'BONUS (TSHS)', w: 14, align: 'c', fmt: '#,##0' },
        { h: '% ACHIEVED', w: 12, align: 'c', fmt: '0.0%' }
      ],
      rows: rows.map(function (r, i) {
        return [i + 1, r.acc, r.name, r.branch, r.bdoName, r.target, r.txn,
                '=MAX(F{r}-G{r},0)', r.bonus || '', '=IF(F{r}=0,0,G{r}/F{r})'];
      }),
      band: true, freeze: 3, bar: 10
    }]);
  }
  /* 2026-12 -> Dec 2026, the way the office names these files */
  function shortMonth(m) {
    var d = new Date(String(m) + '-01T00:00:00');
    return isNaN(d) ? String(m) : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  }

  /* one tidy sheet: a title block, then a header row with a filter on it, and column widths */
  function crdbSheet(name, title, sub, head, rows, widths) {
    return xlFromAoa(name, [[title], [sub], []].concat([head], rows),
                     widths.map(function (w) { return { wch: w }; }),
                     { title: title, sub: sub, freeze: 2 });
  }
  /*
   * EVERY BDO'S OWN TWO WORKBOOKS (v2.4), from the day's CRDB file: the agents
   * in his branches the bank served this month, and the ones it shows not
   * served - sorted by branch, then by float (served) or name (not served),
   * with a sheet per branch behind the full list. One folder per BDO, agents
   * in no BDO's branch under "Unallocated", and a summary workbook on top.
   */
  function crdbZipFiles(d) {
    var asOf = d.last || d.month, when = crdbDayText(d.last);
    var groups = {};
    var grp = function (bdo, name) { var k = bdo || '~'; return groups[k] || (groups[k] = { bdo: bdo, name: bdo ? (name || bdo) : 'Unallocated', served: [], unserved: [] }); };
    (d.bdos || []).forEach(function (b) { grp(b.bdo, b.name); });
    (d.served || []).forEach(function (a) { grp(a.bdo, a.bdoName).served.push(a); });
    (d.unserved || []).forEach(function (a) { grp(a.bdo, a.bdoName).unserved.push(a); });
    var byBranch = function (x, y) { return String(x.branch || '~').localeCompare(String(y.branch || '~')); };
    var G = Object.keys(groups).map(function (k) { return groups[k]; })
      .sort(function (x, y) { return (x.bdo ? 0 : 1) - (y.bdo ? 0 : 1) || x.name.localeCompare(y.name); });
    var files = [], root = 'CRDB ' + asOf + '/', sum = [];
    var sHead = ['No.', 'Branch', 'Agent acc', 'Agent name', 'Phone', 'Physical location', 'MTD float (TZS)', 'MTD txns', 'Float out', 'Float back',
                 'Yesterday (TZS)', 'New yesterday', 'Tills', 'Served mark'];
    var sW = [5, 18, 16, 30, 14, 34, 16, 9, 14, 14, 15, 13, 20, 18];
    var uHead = ['No.', 'Branch', 'Agent acc', 'Agent name', 'Phone', 'Physical location', 'Last served by the bank', 'Ticked served by (bank shows nothing)'];
    var uW = [5, 18, 16, 30, 14, 34, 20, 26];
    var sRow = function (a, i) {
      return [i + 1, a.branch || '-', a.acc, a.name, a.phone || '', a.location || '', a.mValue, a.mVol, a.outValue, a.inValue,
        a.yValue || 0, a.isNew ? 'NEW' : '', (a.tills || '').split(' ').map(function (p) { return p.slice(-3); }).join(', '), a.creditTo || ''];
    };
    var uRow = function (a, i) { return [i + 1, a.branch || '-', a.acc, a.name, a.phone || '', a.location || '', a.lastDay || '', a.tickedByName || '']; };
    G.forEach(function (g, gi) {
      g.served.sort(function (x, y) { return byBranch(x, y) || y.mValue - x.mValue; });
      g.unserved.sort(function (x, y) { return byBranch(x, y) || String(x.name).localeCompare(String(y.name)); });
      var branches = {};
      g.served.concat(g.unserved).forEach(function (a) { branches[a.branch || '-'] = 1; });
      var bl = Object.keys(branches).sort();
      var folder = root + String(gi + 1).padStart(2, '0') + ' ' + safeName(g.name) + '/';
      var fl = g.served.reduce(function (s, a) { return s + a.mValue; }, 0);
      var yv = g.served.reduce(function (s, a) { return s + (a.yValue || 0); }, 0);
      var nw = g.served.filter(function (a) { return a.isNew; }).length;
      var sub = function (n, what) { return what + ': ' + n + ' agents · ' + (bl.join(', ') || '-') + ' · CRDB file of ' + when; };
      var sSheets = [crdbSheet('All served', g.name + ' - SERVED THIS MONTH', sub(g.served.length, 'Served') + ' · float ' + fmt(fl) + ' TZS',
        sHead, g.served.map(sRow), sW)];
      var uSheets = [crdbSheet('All not served', g.name + ' - NOT SERVED THIS MONTH', sub(g.unserved.length, 'Not served'), uHead, g.unserved.map(uRow), uW)];
      if (bl.length > 1) bl.forEach(function (b) {
        var s1 = g.served.filter(function (a) { return (a.branch || '-') === b; });
        var u1 = g.unserved.filter(function (a) { return (a.branch || '-') === b; });
        if (s1.length) sSheets.push(crdbSheet(safeName(b), g.name + ' - ' + b + ' - SERVED', s1.length + ' agents · CRDB file of ' + when, sHead, s1.map(sRow), sW));
        if (u1.length) uSheets.push(crdbSheet(safeName(b), g.name + ' - ' + b + ' - NOT SERVED', u1.length + ' agents · CRDB file of ' + when, uHead, u1.map(uRow), uW));
      });
      files.push({ name: folder + safeName(g.name) + ' - Served (' + g.served.length + ') ' + asOf + '.xlsx', specs: sSheets });
      files.push({ name: folder + safeName(g.name) + ' - Not served (' + g.unserved.length + ') ' + asOf + '.xlsx', specs: uSheets });
      var all = g.served.length + g.unserved.length;
      sum.push([gi + 1, g.name, bl.join(', '), all, g.served.length, all ? Math.round(g.served.length / all * 100) + '%' : '-', g.unserved.length, fl, yv, nw]);
    });
    var tot = sum.reduce(function (s, r) { return [s[0] + r[3], s[1] + r[4], s[2] + r[6], s[3] + r[7], s[4] + r[8], s[5] + r[9]]; }, [0, 0, 0, 0, 0, 0]);
    sum.push(['', 'TOTAL', '', tot[0], tot[1], tot[0] ? Math.round(tot[1] / tot[0] * 100) + '%' : '-', tot[2], tot[3], tot[4], tot[5]]);
    files.unshift({ name: root + '00 Summary ' + asOf + '.xlsx', specs: [crdbSheet('Summary', 'CRDB DAILY - EVERY BDO',
      'CRDB file of ' + when + ' · served and not served this month, by the agents\' branches',
      ['No.', 'BDO', 'Branches', 'Agents in the file', 'Served', 'Served %', 'Not served', 'MTD float (TZS)', 'Yesterday (TZS)', 'New yesterday'], sum,
      [5, 22, 40, 12, 10, 10, 12, 18, 16, 13])] });
    return files;
  }
  function crdbZip() {
    var d = state._crdb;
    if (!d || !d.month || !d.manager) { toast(t('Nothing to download'), 'warn'); return; }
    /* each BDO's workbook is built and squeezed on its own, then they all go
     * into one zip - no library needed for any of it (v2.6) */
    var plan = crdbZipFiles(d);
    netStart();
    return Promise.all(plan.map(function (p) {
      return xlBook(p.specs).then(function (bytes) { return { name: p.name, data: bytes }; });
    })).then(function (files) {
      var blob = new Blob([zipStore(files)], { type: 'application/zip' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'CRDB BDO files ' + (d.last || d.month) + '.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      netEnd();
      toast(t('ZIP ready') + ': ' + fmt(files.length) + ' ' + t('files'), 'ok');
    }).catch(function (e) { netEnd(); toast(t('Could not build the ZIP') + ': ' + e.message, 'err'); });
  }
  function crdbExcel() {
    var d = state._crdb; if (!d || !d.month) { toast(t('Nothing to download'), 'warn'); return; }
    var when = 'CRDB file of ' + crdbDayText(d.last);
    var sheets = [];
    sheets.push(xlAuto('Days', (d.days || []).map(function (x) {
      return { 'Day': x.day, 'Yesterday float (TZS)': x.yValue, 'Yesterday txns': x.yVol, 'Agents served that day': x.yAgents,
        'MTD float (TZS)': x.mValue, 'MTD txns': x.mVol, 'Served MTD': x.mAgents, 'Mapped': x.mapped, 'Not served MTD': x.unserved };
    }), { title: 'THE BANK\'S FILE, DAY BY DAY', sub: when }));
    sheets.push(xlAuto('Yesterday by branch', (d.branchDay || []).map(function (b) {
      return { 'Branch': b.branch || 'Not in our agent list', 'BDO': b.bdoName, 'Served yesterday': b.yAgents, 'Value yesterday': b.yValue, 'Txns yesterday': b.yVol,
        'New this month': b.newCount, 'New agents': b.newAgents.map(function (x) { return x.name + ' (' + x.acc + ')'; }).join(', '),
        'Agents in branch': b.base, 'Served this month': b.mAgents, 'Value this month': b.mValue };
    }), { title: 'YESTERDAY, BRANCH BY BRANCH', sub: when }));
    sheets.push(xlAuto('Tills', (d.tills || []).map(function (x) {
      return { 'Till (POS)': x.pos, 'Name': x.label, 'Held by': x.bdoName, 'Location': x.location, 'Yesterday float': x.yValue, 'Yesterday txns': x.yVol,
        'MTD float': x.mValue, 'MTD txns': x.mVol, 'Agents': x.agents, 'Float out': x.outValue, 'Float back': x.inValue,
        'Days worked': x.activeDays, 'Last worked': x.lastDay };
    }), { title: 'EVERY TILL', sub: when }));
    sheets.push(xlAuto('BDOs', (d.bdos || []).map(function (b) {
      return { 'BDO': b.name, 'Tills': b.tills.join(' '), 'Till float MTD': b.tillValue, 'Till txns MTD': b.tillVol, 'Till float yesterday': b.tillYValue,
        'Branch agents served': b.served, 'Branch agents not served': b.unserved, 'Branch float MTD': b.branchValue,
        'Served ticks': b.ticks, 'Ticks the bank confirms': b.ticksOk };
    }), { title: 'EVERY OFFICER, AS THE BANK SEES HIM', sub: when }));
    sheets.push(xlAuto('Served', (d.served || []).map(function (a) {
      return { 'Agent': a.acc, 'Name': a.name, 'Branch': a.branch, 'BDO': a.bdoName, 'MTD float': a.mValue, 'MTD txns': a.mVol,
        'Float out': a.outValue, 'Float back': a.inValue, 'Yesterday': a.yValue, 'Served mark': a.creditTo, 'Tills': a.tills, 'Phone': a.phone, 'Location': a.location };
    }), { title: 'AGENTS THE BANK SERVED THIS MONTH', sub: when }));
    sheets.push(xlAuto('Not served', (d.unserved || []).map(function (a) {
      return { 'Agent': a.acc, 'Name': a.name, 'Branch': a.branch, 'BDO': a.bdoName, 'Phone': a.phone, 'Location': a.location,
        'Last served by the bank': a.lastDay, 'Ticked served by': a.tickedByName };
    }), { title: 'AGENTS THE BANK SHOWS NOTHING FOR THIS MONTH', sub: when }));
    xlSave('CRDB daily - ' + (d.last || d.month), sheets);
  }
  /*
   * AGENT LOCATIONS (v2.1). Every agent a BDO answers for - served or not -
   * with a box to type the place straight into for the ones that have none.
   * The office sees how far each BDO has got and can open any BDO's list.
   */
  function viewLocations(v) {
    var mgr = isManager();
    v.innerHTML = '<h1 class="page-title">' + t('Agent Locations') + '</h1>' +
      '<p class="page-sub">' + (mgr
        ? t('How many of each BDO\'s agents have a physical location. Open a BDO to see his list.')
        : t('Every agent in your branches, served or not. Type where each one is - a place a colleague can find.')) + '</p>' +
      '<div id="locBox"><div class="note">' + t('Loading') + '...</div></div>';
    locLoad(mgr ? (state._locBdo || '') : '');
  }
  function locLoad(bdo) {
    api('locations_get', { qs: bdo ? '&bdo=' + encodeURIComponent(bdo) : '' }).then(function (d) {
      state._loc = d;
      locPaint();
    }).catch(function (e) { var b = elById('locBox'); if (b) b.innerHTML = errBox(e); });
  }
  function locPaint() {
    var d = state._loc, box = elById('locBox');
    if (!d || !box) return;
    box.innerHTML = (d.manager && !d.items.length && d.summary.length) ? locSummaryHtml(d) : locListHtml(d);
    locFilter();
    var sb = elById('locSearch');
    if (sb) { sb.value = state._locQ || ''; sb.addEventListener('input', function () { state._locQ = sb.value; locFilter(); }); locFilter(); }
  }
  function locSummaryHtml(d) {
    var S = d.summary.slice().sort(function (a, b) { return (b.total - b.located) - (a.total - a.located); });
    var tot = S.reduce(function (s, x) { return s + x.total; }, 0), got = S.reduce(function (s, x) { return s + x.located; }, 0);
    var rows = S.map(function (x) {
      var p = crdbPct(x.located, x.total);
      return '<tr><td class="c-name"><b>' + esc(x.name) + '</b><div class="note">' + esc(x.branches.join(', ') || t('no branch - his round')) + '</div></td>' +
        '<td class="c-meta" data-l="' + esc(t('Agents')) + '">' + fmt(x.total) + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('With location')) + '">' + fmt(x.located) + (x.total ? ' <span class="tile-pct ' + pctBand(p) + '">' + p + '%</span>' : '') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Missing')) + '">' + (x.total - x.located ? '<span class="crdb-down">' + fmt(x.total - x.located) + '</span>' : '<span class="crdb-up">0</span>') + '</td>' +
        '<td><button class="ghost mini" data-action="locBdo" data-v="' + esc(x.bdo) + '">' + t('Open') + '</button></td></tr>';
    }).join('');
    return '<div class="grid cards" style="margin-bottom:14px">' +
      kpiTile('pin', t('Agents with a location'), fmt(got) + ' / ' + fmt(tot), got, tot, t('in the BDOs\' branches')) +
      kpiTile('alert', t('Still missing'), fmt(tot - got), null, null, '') +
      (d.noBranch && d.noBranch.total ? kpiTile('users', t('In no BDO\'s branch'), fmt(d.noBranch.total), d.noBranch.located, d.noBranch.total,
        fmt(d.noBranch.located) + ' ' + t('with a location')) : '') + '</div>' +
      '<div class="panel"><h2>' + svg('pin') + t('Each BDO') + '</h2><div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>' + t('BDO') +
      '</th><th>' + t('Agents') + '</th><th>' + t('With location') + '</th><th>' + t('Missing') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  function locListHtml(d) {
    var I = d.items || [];
    var got = I.filter(function (a) { return (a.physical_location || '').trim(); }).length;
    var canEdit = can('mybase', 'e');
    var f = state._locF || 'missing';
    var count = function (k) { return I.filter(function (a) { return locMatch(a, k); }).length; };
    var chips = [['missing', t('Missing')], ['all', t('All')], ['bank', t('Served by the bank')], ['nobank', t('Not served by the bank')]]
      .map(function (x) {
        return '<button class="role-chip' + (x[0] === f ? ' active' : '') + '" data-action="locF" data-v="' + x[0] + '">' + esc(x[1]) + ' (' + fmt(count(x[0])) + ')</button>';
      }).join('');
    var rows = I.map(function (a, i) {
      var loc = (a.physical_location || '').trim();
      var bank = a.bank === 'served' ? '<span class="pill ok">' + t('Bank: served') + '</span>'
        : a.bank === 'unserved' ? '<span class="pill bad">' + t('Bank: not served') + '</span>' : '<span class="note">-</span>';
      var cell = loc ? locCellHtml(a)
        : (canEdit ? '<div class="loc-quick"><input id="lq' + a.id + '" placeholder="' + esc(t('e.g. Sakina, near the mosque')) + '">' +
            '<button class="btn mini" data-action="locQuick" data-id="' + a.id + '">' + t('Save') + '</button></div>'
          : '<span class="pill bad">missing</span>');
      return '<tr id="lr' + a.id + '" data-k="' + (loc ? 'has' : 'missing') + ' ' + (a.bank || 'none') + '" data-s="' +
        esc(((a.name || '') + ' ' + (a.acc || '') + ' ' + (a.branch || '') + ' ' + loc).toLowerCase()) + '">' +
        '<td class="c-meta" data-l="No.">' + (i + 1) + '</td>' +
        '<td class="c-name">' + esc(a.name || '-') + '<div class="note">' + esc(a.acc) + '</div></td>' +
        '<td class="c-meta" data-l="branch">' + esc(a.branch || '-') + '</td>' +
        '<td class="c-meta" data-l="phone">' + (a.phone ? telHtml(a.phone) : '-') + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('This month')) + '">' + bank +
          (a.servedByName ? '<div class="note">' + t('served mark') + ': ' + esc(a.servedByName) + '</div>' : '') + '</td>' +
        '<td class="c-meta loc-td" data-l="location">' + cell + '</td></tr>';
    }).join('') || '<tr><td colspan="6">' + emptyState('pin', t('No agents'),
      d.byRound ? t('No branch is assigned and the round is empty this month.') : t('No agents in these branches.')) + '</td></tr>';
    var p = crdbPct(got, I.length);
    return (d.manager ? '<div class="row" style="margin-bottom:10px"><button class="ghost mini" data-action="locBdo" data-v="">&larr; ' + t('All BDOs') + '</button></div>' : '') +
      '<div class="grid cards" id="locTile" style="margin-bottom:14px">' + locTileHtml(d) + '</div>' +
      '<div class="panel"><p class="note">' + (d.byRound ? t('No branch assigned - this is the round for') + ' ' + esc(monthText(d.month)) + '.'
        : t('Branches') + ': ' + esc(d.branches.join(', '))) +
      (d.crdbMonth ? ' &middot; ' + t('Bank status from the CRDB file of') + ' ' + esc(monthText(d.crdbMonth)) + '.' : '') + '</p>' +
      '<div class="role-chips">' + chips + '</div>' +
      (I.length > 8 ? '<div class="field" style="margin-bottom:10px"><label>' + t('Search') + '</label><input id="locSearch" autocomplete="off" placeholder="' +
        esc(t('name, acc, branch, place...')) + '"></div>' : '') +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>No.</th><th>' + t('Agent') + '</th><th>' + t('Branch') + '</th><th>' + t('Phone') +
      '</th><th>' + t('This month') + '</th><th>' + t('Location') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (p === 100 && I.length ? '<p class="note crdb-up">' + t('Every agent has a location.') + '</p>' : '') + '</div>';
  }
  function locTileHtml(d) {
    var I = d.items || [], got = I.filter(function (a) { return (a.physical_location || '').trim(); }).length;
    return kpiTile('pin', (d.manager ? d.bdoName + ': ' : '') + t('agents with a location'), fmt(got) + ' / ' + fmt(I.length), got, I.length,
      fmt(I.length - got) + ' ' + t('still to find'));
  }
  function locMatch(a, k) {
    var has = !!(a.physical_location || '').trim();
    return k === 'all' ? true : k === 'missing' ? !has : k === 'bank' ? a.bank === 'served' : a.bank !== 'served';
  }
  /* the chip and the search together decide which rows show - no repaint, so a typed box is never lost */
  function locFilter() {
    var box = elById('locBox'); if (!box) return;
    var f = state._locF || 'missing', q = (state._locQ || '').trim().toLowerCase();
    box.querySelectorAll('tbody tr[data-k]').forEach(function (tr) {
      var k = tr.getAttribute('data-k');
      var ok = f === 'all' || (f === 'missing' && k.indexOf('missing') === 0) || (f === 'bank' && / served$/.test(k)) || (f === 'nobank' && !/ served$/.test(k));
      tr.style.display = ok && (!q || tr.getAttribute('data-s').indexOf(q) >= 0) ? '' : 'none';
    });
  }
  function locQuickSave(id) {
    var inp = elById('lq' + id); if (!inp) return;
    var val = inp.value.trim();
    if (val.length < 3) { toast(t('Describe the place properly - a few words a colleague can follow'), 'warn'); inp.focus(); return; }
    api('agent_location_set', { body: { agentId: Number(id), location: val } }).then(function (r) {
      var a = ((state._loc || {}).items || []).filter(function (x) { return x.id === Number(id); })[0];
      if (a) { a.physical_location = val; a.locBy = r.locBy; a.locByName = r.locByName; a.locAt = new Date().toISOString().slice(0, 10); }
      /* the row stays where it is, now with its place - no repaint, nothing else typed is lost */
      var tr = elById('lr' + id);
      if (tr && a) {
        tr.querySelector('.loc-td').innerHTML = locCellHtml(a);
        tr.setAttribute('data-k', 'has ' + (a.bank || 'none'));
        tr.setAttribute('data-s', tr.getAttribute('data-s') + ' ' + val.toLowerCase());
        tr.classList.add('loc-done');
      }
      var I = state._loc.items, got = I.filter(function (x) { return (x.physical_location || '').trim(); }).length;
      var tl = elById('locTile'); if (tl) tl.innerHTML = locTileHtml(state._loc);
      toast(t('Location saved') + ' - ' + fmt(got) + ' / ' + fmt(I.length), 'ok');
      /* jump to the next empty box */
      var next = Array.prototype.slice.call(document.querySelectorAll('#locBox .loc-quick input')).filter(function (x) { return x.offsetParent; })[0];
      if (next) next.focus();
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  function unservedExcel() {
    var d = state._uns; if (!d || !(d.items || []).length) { toast(t('Nothing to download'), 'warn'); return; }
    var data = d.items.map(function (a, i) {
      return { 'No.': i + 1, 'Acc Number': a.acc, 'Acc Name': a.name, 'Branch': a.branch, 'Activation Status': a.actStatus,
               'Phone': a.phone, 'Physical Location': a.physical_location, 'Location by': a.locByName || '',
               'Served this month by': a.servedByName || '' };
    });
    xlOne('Unserved', data, 'Unserved agents - ' + monthText(d.month),
          { title: 'AGENTS NOT YET SERVED', sub: 'Month: ' + monthText(d.month) });
  }
  /*
   * THE TICKS AS A WORKBOOK (v1.98): today's by default, the month's when that
   * list is showing. A summary of every BDO, every tick on one sheet, then one
   * sheet per BDO with his own agents - the way the office hands lists out.
   */
  function raceExcel() {
    var d = state._race; if (!d) return;
    var list = state._raceList === 'month' ? 'month' : 'today';
    var claims = (d.claims || []).filter(function (c) { return list === 'month' || c.today; });
    if (!claims.length) { toast(list === 'today' ? t('Nobody ticked yet today') : t('No ticks this month yet'), 'warn'); return; }
    var ST = { pending: 'Waiting for the file', confirmed: 'Confirmed by the file', short: 'Still short', nofile: 'Not in the file' };
    var when = list === 'today'
      ? new Date(d.today + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
      : d.monthName;
    var stamp = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', year: 'numeric',
                                                   hour: '2-digit', minute: '2-digit' });
    function top() {
      return [['HARDWARE SUPERMARKETS – CRDB SUPER AGENT'], ['TRANSACTION ACCELERATION – AGENTS TICKED AS FINISHED'],
              [(list === 'today' ? 'Day: ' : 'Month: ') + when], ['Downloaded: ' + stamp], []];
    }
    var by = {}, order = [];
    claims.forEach(function (c) { if (!by[c.bdo]) { by[c.bdo] = []; order.push(c.bdo); } by[c.bdo].push(c); });
    order.sort(function (x, y) { return by[y].length - by[x].length || String(by[x][0].bdoName).localeCompare(by[y][0].bdoName); });
    function count(cs, st) { return cs.filter(function (c) { return c.status === st; }).length; }

    var sum = top().concat([['No.', 'BDO', 'Agents ticked', 'Confirmed', 'Still short', 'Waiting for the file', 'Not in the file']]);
    order.forEach(function (b, i) {
      var cs = by[b];
      sum.push([i + 1, cs[0].bdoName, cs.length, count(cs, 'confirmed'), count(cs, 'short'), count(cs, 'pending'), count(cs, 'nofile')]);
    });
    sum.push(['', 'ALL BDOs', claims.length, count(claims, 'confirmed'), count(claims, 'short'), count(claims, 'pending'), count(claims, 'nofile')]);

    var HEAD = ['No.', 'Agent Acc', 'Agent Name', 'Phone', 'Branch', 'Ticked at', 'Withdraw Txns', 'Withdraw Target', 'Balance', 'Status'];
    function rowOf(c, i) {
      return [i + 1, c.acc, c.name, c.phone || '', c.branch, list === 'today' ? c.at.slice(11) : c.at,
              c.txn, c.target, Math.max(0, c.target - c.txn), ST[c.status] || c.status];
    }
    var all = top().concat([['No.', 'BDO'].concat(HEAD.slice(1))]);
    var n = 0;
    order.forEach(function (b) { by[b].forEach(function (c) { var r = rowOf(c, n++); all.push([r[0], c.bdoName].concat(r.slice(1))); }); });

    var cols = [{ wch: 6 }, { wch: 16 }, { wch: 30 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 15 }, { wch: 9 }, { wch: 20 }];
    /* the status reads at a glance: confirmed green, still short red */
    function paintStatus(i, v) {
      if (String(v) !== v || ['Confirmed by the file', 'Still short', 'Waiting for the file', 'Not in the file'].indexOf(v) < 0) return null;
      return { bold: true, color: v === 'Confirmed by the file' ? XLC.green : (v === 'Still short' ? XLC.red : XLC.purple) };
    }
    var sheets = [
      xlFromAoa('Summary', sum, [{ wch: 6 }, { wch: 26 }, { wch: 14 }, { wch: 11 }, { wch: 11 }, { wch: 19 }, { wch: 15 }]),
      xlFromAoa('All BDOs', all, [{ wch: 6 }, { wch: 22 }].concat(cols.slice(1)), { cellStyle: paintStatus })
    ];
    var used = { summary: 1, 'all bdos': 1 };
    order.forEach(function (b) {
      var cs = by[b];
      var aoa = top().concat([['BDO: ' + cs[0].bdoName + ' – ' + cs.length + (cs.length === 1 ? ' agent ticked' : ' agents ticked')], [], HEAD]);
      cs.forEach(function (c, i) { aoa.push(rowOf(c, i)); });
      /* a sheet name is 31 characters at most and some characters are not allowed */
      var nm = String(cs[0].bdoName || b).replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 28) || 'BDO';
      var key = nm.toLowerCase(), k = 2;
      while (used[key]) { nm = nm.slice(0, 26) + ' ' + k++; key = nm.toLowerCase(); }
      used[key] = 1;
      sheets.push(xlFromAoa(nm, aoa, cols, { cellStyle: paintStatus }));
    });
    xlSave('Txn acceleration ticks - ' + when, sheets);
  }
  /* the board on every dashboard: today's count, each officer, and the agents */
  function accelRaceLoad() {
    var box = elById('raceBox'); if (!box) return;
    api('accel_race').then(function (d) {
      state._race = d;
      state.accelOpen = !!d.open;
      var b2 = elById('raceBox'); if (b2) b2.innerHTML = accelRaceHtml(d);
    }).catch(function () { var b3 = elById('raceBox'); if (b3) b3.innerHTML = ''; });
  }
  function accelRaceHtml(d) {
    var T = d.totals || {};
    var mgr = isManager();
    /* nothing to show an officer while it is closed and nobody has ticked */
    if (!d.open && !T.month && !mgr) return '';
    var list = state._raceList === 'month' ? 'month' : 'today';
    var all = d.claims || [];
    var todays = all.filter(function (c) { return c.today; });
    var shown = list === 'month' ? all : todays;
    function stat(v, label, cls) {
      return '<div class="race-stat' + (cls ? ' ' + cls : '') + '"><b>' + v + '</b><span>' + label + '</span></div>';
    }
    var head = '<div class="row" style="align-items:center;margin-bottom:6px">' +
      '<h2 style="margin:0">' + svg('zap') + t('Transaction acceleration race') + '</h2>' +
      (d.open ? '<span class="pill ok">' + t('Ticking open') + '</span>' : '<span class="pill dim">' + t('Ticking closed') + '</span>') +
      '<div class="spacer"></div>' +
      (mgr ? '<button class="' + (d.open ? 'ghost' : 'btn') + ' mini" data-action="accelToggle" data-open="' + (d.open ? '0' : '1') + '">' +
        (d.open ? t('Close ticking') : t('Open ticking')) + '</button>' : '') + '</div>' +
      '<p class="note" style="margin:0 0 12px">' + (d.open
        ? t('BDOs tick the agents they believe have reached their withdraw target. The next performance file checks every tick.')
        : mgr ? t('Open ticking and every BDO can mark the agents he believes have finished their withdraw target. The next performance file checks every tick.')
              : t('Ticking is closed. These are this month\'s ticks and what the file said about them.')) + '</p>';
    var hero = '<div class="race-hero"><div class="race-big"><b>' + fmt(T.today || 0) + '</b><span>' +
      t('agents ticked as finished today') + '</span></div><div class="race-stats">' +
      stat(fmt(T.month || 0), t('ticked this month')) +
      stat(fmt(T.confirmed || 0), t('confirmed by the file'), 'ok') +
      stat(fmt(T.short || 0), t('file: still short'), 'bad') +
      stat(fmt(T.pending || 0), t('waiting for the file'), 'gold') +
      stat(fmt(T.achieved || 0) + '<small> / ' + fmt(T.withTarget || 0) + '</small>', t('achieved in the file')) +
      '</div></div>';
    var rows = (d.perBdo || []).map(function (p) {
      var me = p.bdo === d.me;
      return '<tr' + (me ? ' class="race-me"' : '') + '><td>' + esc(p.name) + (me ? ' <span class="pill fire">' + t('you') + '</span>' : '') + '</td>' +
        '<td class="race-n">' + fmt(p.today) + '</td><td>' + fmt(p.month) + '</td><td>' + fmt(p.confirmed) + '</td>' +
        '<td>' + fmt(p.short) + '</td><td>' + fmt(p.pending) + '</td><td>' + fmt(p.achieved) + ' / ' + fmt(p.withTarget) + '</td></tr>';
    }).join('');
    var board = '<div class="tablewrap" style="margin-bottom:14px"><table class="race-table"><thead><tr><th>BDO</th><th>' + t('Today') + '</th><th>' +
      t('This month') + '</th><th>' + t('Confirmed') + '</th><th>' + t('Still short') + '</th><th>' + t('Waiting') + '</th><th>' +
      t('Achieved in the file') + '</th></tr></thead><tbody>' + rows +
      '<tr class="race-total"><td>' + t('All BDOs') + '</td><td class="race-n">' + fmt(T.today || 0) + '</td><td>' + fmt(T.month || 0) + '</td><td>' +
      fmt(T.confirmed || 0) + '</td><td>' + fmt(T.short || 0) + '</td><td>' + fmt(T.pending || 0) + '</td><td>' +
      fmt(T.achieved || 0) + ' / ' + fmt(T.withTarget || 0) + '</td></tr></tbody></table></div>';
    var me2 = d.me;
    var agentRows = shown.map(function (c) {
      var rm = c.status === 'pending' && (mgr || (c.bdo === me2 && can('mybase', 'e')))
        ? ' <button class="ghost tiny" data-action="accelUnclaim" data-id="' + c.agentId + '">' + t('Remove') + '</button>' : '';
      return '<tr><td class="c-name">' + esc(c.name) + '<div class="note">' + esc(c.acc) + '</div></td>' +
        '<td class="c-meta" data-l="' + esc(t('Branch')) + '">' + esc(c.branch || '-') + '</td>' +
        '<td class="c-meta" data-l="BDO">' + esc(c.bdoName) + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('When')) + '">' + esc(list === 'today' ? c.at.slice(11) : c.at) + '</td>' +
        '<td class="c-meta" data-l="' + esc(t('Txn / target')) + '">' + fmt(c.txn) + ' / ' + fmt(c.target) + '</td>' +
        '<td class="c-kpis">' + claimPill(c.status, c.target - c.txn) + rm + '</td></tr>';
    }).join('') || '<tr><td colspan="6">' + emptyState('zap', list === 'today' ? t('Nobody ticked yet today') : t('No ticks this month yet'),
      d.open ? t('Tick an agent from My Branch, the agent list or Follow-up once he has reached his withdraw target.') : '') + '</td></tr>';
    var listHead = '<div class="row" style="gap:6px;margin-bottom:8px">' +
      '<button class="role-chip' + (list === 'today' ? ' active' : '') + '" data-action="raceList" data-v="today">' + t('Today') + ' <b>' + fmt(todays.length) + '</b></button>' +
      '<button class="role-chip' + (list === 'month' ? ' active' : '') + '" data-action="raceList" data-v="month">' + t('This month') + ' <b>' + fmt(all.length) + '</b></button>' +
      '</div>';
    return '<div class="panel race">' + head + hero + board + listHead +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>' + t('Agent') + '</th><th>' + t('Branch') + '</th><th>BDO</th><th>' +
      t('When') + '</th><th>' + t('Txn / target') + '</th><th>' + t('Status') + '</th></tr></thead><tbody>' + agentRows + '</tbody></table></div></div>';
  }
  function agentRowHtml(a, editable, restricted) {
    var partnerServed = a.kpi && a.kpi.served && a.kpi.served.by === 'partners';
    /* The pill states the FACT and stops there. Who may act on it is no longer
     * one answer: it is the OM's to award, unless he has trusted this officer
     * with partner work (v1.64.0), and the card cannot tell which officer is
     * reading it. A man who may not take the agent is told so plainly the
     * moment he taps; a man who may just takes him. */
    var award = (partnerServed && isManager())
      ? ' <button class="ghost mini" data-action="awardPartner" data-id="' + a.id +
        '" data-name="' + esc(a.name) + '" data-loc="' + esc(a.physical_location || '') + '">' +
        t('Award to a BDO') + '</button>'
      : '';
    var name = esc(a.name) + (partnerServed
      ? ' <span class="pill fire" title="' + esc(t('The file credits the PARTNER with serving this agent')) + '">PARTNER</span>' + award
      : '');
    return '<tr data-agent="' + a.id + '"' + accelRowCls(a) + '><td class="c-meta" data-l="acc">' + esc(a.acc) + '</td>' +
      '<td class="c-name">' + name + ' ' + bandPill(a.band) + actInfoHtml(a) + '</td>' +
      '<td class="c-meta" data-l="phone">' + telHtml(a.phone) + '</td><td class="c-meta" data-l="branch">' + esc(a.branch || '-') + '</td>' +
      '<td class="c-meta" data-l="location">' + locCellHtml(a) + '</td>' +
      '<td class="c-kpis"><div class="kchips">' + kpiChips(a, editable) + accelChip(a) + accelClaimHtml(a, editable) + '</div></td>' +
      '</tr>';
  }
  function agentsBodyLoad() {
    var body = elById('agentsBody'); if (!body) return;
    var seq = ++state._agentSeq;
    var qs = '&page=' + (state.agentPage || 1) + '&per=' + (state.agentPer || 50) +
      (state._agentSearch ? '&search=' + encodeURIComponent(state._agentSearch) : '') +
      (state._agentField ? '&field=' + state._agentField : '') +
      (state._fserved ? '&fserved=' + state._fserved : '') +
      (state._fvisit ? '&fvisit=' + state._fvisit : '') +
      (state._fapk ? '&fapk=' + state._fapk : '') +
      (state._factive ? '&factive=' + state._factive : '') +
      (state._fband ? '&fband=' + state._fband : '') +
      (state._faccel ? '&faccel=' + state._faccel : '');
    api('agents', { qs: qs }).then(function (d) {
      if (seq !== state._agentSeq) return; // stale response - a newer search is in flight
      state._agentsMeta = d;
      /* the month decides which KPI chips this list draws */
      if (d.activeKpis) state.activeKpis = d.activeKpis;
      if (d.accelClaimsOpen != null) state.accelOpen = !!d.accelClaimsOpen;
      var rbn = elById('raceBan'); if (rbn) rbn.innerHTML = raceBanner(false);
      var editable = can('mybase', 'e') && d.monthStatus === 'OPEN';
      var cols = 6;
      var rows = (d.items || []).map(function (a) { return agentRowHtml(a, editable, d.restricted); }).join('')
        || '<tr><td colspan="' + cols + '">' + emptyState('users', 'No agents found', state._agentSearch ? 'Try a different search.' : 'The OM uploads the agent performance file.') + '</td></tr>';
      body.innerHTML = rows;
      var info = elById('agentsInfo');
      if (info) info.textContent = fmt(d.total) + ' agents - page ' + d.page + ' of ' + d.pages;
      /* explain a switched-off chip set instead of leaving dead buttons */
      var offBox = elById('markOffNote');
      if (offBox) offBox.innerHTML = markingOffNote(d.monthStatus);
      var prev = elById('agentsPrev'), next = elById('agentsNext');
      if (prev) prev.disabled = d.page <= 1;
      if (next) next.disabled = d.page >= d.pages;
    }).catch(function (e) { body.innerHTML = '<tr><td colspan="7"><span class="err">' + esc(e.message) + '</span></td></tr>'; });
  }
  /* Loud banner when the uploaded files don't match each other, plus a plain
   * explanation of WHY KPI marking is switched off - so it is never a silent
   * "the buttons just don't work". */
  function deployWarning() {
    if (!state.serverVersion || state.serverVersion === APP_VERSION) return '';
    return '<div class="panel" style="border-color:var(--bad)"><h2>' + svg('alert') + ' ' + t('App files do not match') + '</h2>' +
      '<p class="note">' + t('Browser files are version') + ' <b>' + esc(APP_VERSION) + '</b>, ' +
      t('the server is') + ' <b>' + esc(state.serverVersion) + '</b>. ' +
      t('Only some files were uploaded. Re-deploy every file, then press Ctrl+F5.') + '</p></div>';
  }
  function markingOffNote(monthStatus) {
    if (can('mybase', 'e') && monthStatus === 'OPEN') return '';
    var why = !can('mybase', 'e')
      ? t('Your role cannot mark KPIs - ask the admin to switch ON "My Agent Base -> Edit" for your role.')
      : t('The month is') + ' ' + esc(monthStatus || '-') + ' - ' + t('KPIs can only be marked while the month is OPEN.');
    return '<div class="panel" style="border-color:var(--bad)"><h2>' + svg('alert') + ' ' + t('Marking is switched off') + '</h2>' +
      '<p class="note">' + why + '</p></div>';
  }
  /*
   * ===================== THE ACTIVENESS SCREEN =====================
   *
   * Waking agents was spread over four screens and so it lived on none of
   * them: the sleeping list under My Agent Base, the wake chip on the agent
   * card, the recruits in their own pipeline, the sweep on the dashboard. An
   * officer had to remember where each piece was in order to do one job.
   *
   * It is one job, so it is one screen: who is asleep, who he has woken, and
   * who he has brought in - the last two being the two halves of the same KPI,
   * which is why showing them apart was showing half a score.
   */
  /*
   * ===================== FOLLOW-UP =====================
   *
   * Two lists, per branch: agents who were ACTIVE in the month's base file
   * and have gone INACTIVE since, and agents still short of their Withdraw
   * Target, nearest to finishing first. An officer sees his own branches;
   * the OM picks an officer, all of them, or the branches nobody holds.
   */
  function viewFollowup(v) {
    v.innerHTML =
      '<h1 class="page-title">' + t('Follow-up') + '</h1>' +
      '<p class="page-sub">' + (isManager()
        ? t('Agents who went inactive since the base file, and agents still short of their acceleration target - by BDO.')
        : t('Agents in your branches who went inactive since the base file, and the ones still short of their acceleration target.')) + '</p>' +
      '<div id="fuBox"><div class="note">' + t('Loading') + '...</div></div>';
    followupLoad();
  }
  function followupLoad() {
    var box = elById('fuBox'); if (!box) return;
    var qs = '&month=' + encodeURIComponent(state.month || state.openMonth || curMonth()) +
      (isManager() && state._fuBdo ? '&bdo=' + encodeURIComponent(state._fuBdo) : '');
    api('followup', { qs: qs }).then(function (d) {
      state._fu = d;
      if (d.accelClaimsOpen != null) state.accelOpen = !!d.accelClaimsOpen;
      box.innerHTML = followupHtml(d);
    }).catch(function (e) { box.innerHTML = errBox(e); });
  }
  function followupHtml(d) {
    var tab = state._fuTab || 'lost';
    var all = isManager() && !d.bdo;
    var picker = isManager()
      ? '<div class="field"><label>' + t('BDO') + '</label><select data-change="fuBdo">' +
        '<option value="">' + t('All BDOs') + '</option>' +
        (d.bdos || []).map(function (b) {
          return '<option value="' + esc(b.bdo) + '"' + (d.bdo === b.bdo ? ' selected' : '') + '>' + esc(b.name) + '</option>';
        }).join('') +
        '<option value="~unallocated"' + (d.bdo === '~unallocated' ? ' selected' : '') + '>' + t('Unallocated branches') + '</option>' +
        '</select></div>'
      : '';
    var head = '<div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap;margin-bottom:10px">' + picker +
      '<button class="' + (tab === 'lost' ? 'btn' : 'ghost') + ' mini" data-action="fuTab" data-t="lost">' +
      t('Turned inactive') + ' (' + fmt((d.lost || []).length) + ')</button>' +
      '<button class="' + (tab === 'accel' ? 'btn' : 'ghost') + ' mini" data-action="fuTab" data-t="accel">' +
      t('Acceleration pending') + ' (' + fmt((d.accel || []).length) + ')</button>' +
      '</div>' +
      '<p class="note" style="margin:0 0 8px">' + esc(d.name) +
      ((d.branches || []).length ? ' &middot; ' + esc(d.branches.join(', ')) : '') +
      ' &middot; ' + esc(d.monthName) + ' &middot; ' + fmt(d.agents) + ' ' + t('agents') + '</p>';
    var who = function (a) { return all ? '<td class="c-meta" data-l="BDO">' + esc(a.bdoName) + '</td>' : ''; };
    var whoTh = all ? '<th>BDO</th>' : '';
    var work = function (a) {
      return (a.visited ? '<span class="pill ok">' + t('Visited') + '</span> ' : '<span class="pill dim">' + t('Not visited') + '</span> ') +
        (a.served ? '<span class="pill ok">' + t('Served') + '</span>' : '') +
        (a.wontReturn ? ' <span class="pill bad">' + t('not coming back') + '</span>' : '');
    };
    var body;
    if (tab === 'accel') {
      var rowsA = (d.accel || []).map(function (a, i) {
        return '<tr><td class="c-meta" data-l="No.">' + (i + 1) + '</td>' +
          '<td class="c-name">' + esc(a.name) + ' ' + bandPill(a.band) + '<div class="note">' + esc(a.acc) + '</div></td>' +
          '<td class="c-meta" data-l="phone">' + telHtml(a.phone) + '</td>' +
          '<td class="c-meta" data-l="branch">' + esc(a.branch || '-') + '</td>' + who(a) +
          '<td class="c-meta" data-l="target">' + fmt(a.target) + '</td>' +
          '<td class="c-meta" data-l="done">' + fmt(a.txn) + '</td>' +
          '<td class="c-kpis"><span class="kchip bad-off">' + fmt(a.left) + ' ' + t('left') + '</span>' +
          accelClaimHtml({ id: a.id, accel: { done: false }, accelClaim: a.claim }, d.month === (state.openMonth || d.month)) + '</td></tr>';
      }).join('') || '<tr><td colspan="' + (all ? 8 : 7) + '">' + emptyState('zap', t('Nobody pending'),
        d.accelTotal ? t('Every agent with a target has reached it.') : t('No withdraw targets yet this month.')) + '</td></tr>';
      body = '<p class="note" style="margin:0 0 8px">' + fmt(d.accelDone) + ' ' + t('of') + ' ' + fmt(d.accelTotal) + ' ' +
        t('achieved. Fewest transactions left at the top.') + '</p>' +
        '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>No.</th><th>' + t('Agent') + '</th><th>' + t('Phone') +
        '</th><th>' + t('Branch') + '</th>' + whoTh + '<th>' + t('Target') + '</th><th>' + t('Done') + '</th><th>' + t('Left') +
        '</th></tr></thead><tbody>' + rowsA + '</tbody></table></div>';
    } else {
      var rowsL = (d.lost || []).map(function (a, i) {
        return '<tr><td class="c-meta" data-l="No.">' + (i + 1) + '</td>' +
          '<td class="c-name">' + esc(a.name) + ' ' + bandPill(a.band) + '<div class="note">' + esc(a.acc) + '</div></td>' +
          '<td class="c-meta" data-l="phone">' + telHtml(a.phone) + '</td>' +
          '<td class="c-meta" data-l="branch">' + esc(a.branch || '-') + '</td>' + who(a) +
          '<td class="c-meta" data-l="location">' + (a.loc ? esc(a.loc) : '<span class="pill bad">' + t('missing') + '</span>') + '</td>' +
          '<td class="c-kpis">' + work(a) + '</td></tr>';
      }).join('') || '<tr><td colspan="' + (all ? 7 : 6) + '">' + emptyState('check', t('None'),
        !d.baseLoaded ? t('This month\'s base file has not been uploaded yet.')
          : !d.perfLoaded ? t('No performance file uploaded yet this month.')
          : t('No agent has gone inactive since the base file.')) + '</td></tr>';
      body = '<p class="note" style="margin:0 0 8px">' + t('Active in the base file, inactive now. Highest earners first.') + '</p>' +
        '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>No.</th><th>' + t('Agent') + '</th><th>' + t('Phone') +
        '</th><th>' + t('Branch') + '</th>' + whoTh + '<th>' + t('Location') + '</th><th>' + t('This month') +
        '</th></tr></thead><tbody>' + rowsL + '</tbody></table></div>';
    }
    return '<div class="panel">' + head + body + '</div>';
  }
  /* both lists in one workbook, the way the office would send them */
  function followupExport() {
    var d = state._fu; if (!d) return;
    var withBdo = isManager() && !d.bdo;
    var top = [['HARDWARE SUPERMARKETS – CRDB SUPER AGENT'], ['FOLLOW-UP – ' + String(d.name).toUpperCase()],
               ['Month: ' + d.monthName + (d.branches && d.branches.length ? '   Branch: ' + d.branches.join(', ') : '')],
               ['Date: ' + d.generated], []];
    var lost = top.concat([['No.', 'Agent Acc', 'Agent Name', 'Phone', 'Branch'].concat(withBdo ? ['BDO'] : [])
      .concat(['Location', 'List', 'Visited', 'Served'])]);
    (d.lost || []).forEach(function (a, i) {
      lost.push([i + 1, a.acc, a.name, a.phone, a.branch].concat(withBdo ? [a.bdoName] : [])
        .concat([a.loc, a.band, a.visited ? 'YES' : 'NO', a.served ? 'YES' : 'NO']));
    });
    var acc = top.concat([['No.', 'Agent Acc', 'Agent Name', 'Phone', 'Branch'].concat(withBdo ? ['BDO'] : [])
      .concat(['Withdraw Target', 'Withdraw Txns', 'Balance'])]);
    (d.accel || []).forEach(function (a, i) {
      acc.push([i + 1, a.acc, a.name, a.phone, a.branch].concat(withBdo ? [a.bdoName] : [])
        .concat([a.target, a.txn, a.left]));
    });
    var widths = [{ wch: 6 }, { wch: 16 }, { wch: 30 }, { wch: 14 }, { wch: 16 }].concat(withBdo ? [{ wch: 18 }] : []);
    /* a NO in the visited or served column is the reason the row is here */
    function paintYesNo(i, v) {
      return (v === 'NO' || v === 'YES') ? { bold: true, color: v === 'NO' ? XLC.red : XLC.green } : null;
    }
    xlSave('Follow-up - ' + d.name + ' - ' + d.monthName, [
      xlFromAoa('Turned Inactive', lost, widths.concat([{ wch: 26 }, { wch: 6 }, { wch: 8 }, { wch: 8 }]),
                { cellStyle: paintYesNo }),
      xlFromAoa('Acceleration Pending', acc, widths.concat([{ wch: 15 }, { wch: 14 }, { wch: 9 }]))
    ]);
  }
  function viewActiveness(v) {
    v.innerHTML =
      '<h1 class="page-title">' + t('Activeness') + '</h1>' +
      '<p class="page-sub">' + t('Sleeping agents, the ones you have woken, and the ones you have brought in.') + '</p>' +
      /* ON TOP, because it is the thing he came to do when he has just signed
       * somebody up - and a form three screens away is a form filled in at the
       * end of the week from memory, if at all. Field officers only: the credit
       * goes to whoever adds him, and an OM adding agents would be crediting
       * himself for another man's recruit. */
      (can('mybase', 'e') && !isOfficeRole() ? recruitFormHtml() : '') +
      (isManager()
        ? '<div class="row" style="margin-bottom:10px"><div class="spacer"></div>' +
          '<button class="ghost" data-action="noticeCompose">' + svg('alert') + t('Tell the whole office') + '</button></div>'
        : '') +
      sweepPanelHtml() +
      (isManager() ? sweepAdminHtml() : '') +
      '<div id="actBox"><div class="note">' + t('Loading') + '...</div></div>';
    sweepLoad();
    if (isManager()) sweepAdminLoad(0);
    activenessLoad();
  }
  /* A NEW AGENT, straight into the main database and his round, in one step. */
  /* A branch he does not hold would take the agent out of his own round the
   * moment it is saved, so where we know his branches he picks one. */
  function branchPicker(id) {
    var mine = state._myBranches || [];
    if (!mine.length) return '<input id="' + id + '" maxlength="128" placeholder="' + esc(t('e.g. HYDOM')) + '">';
    return '<select id="' + id + '">' + mine.map(function (b) {
      return '<option value="' + esc(b) + '">' + esc(b) + '</option>';
    }).join('') + '</select>';
  }
  function recruitFormHtml() {
    return '<div class="panel"><h2>' + svg('users') + t('Add an agent I have just recruited') + '</h2>' +
      '<p class="note">' + t('He is added to the main agent list, to your round, and to your activeness at once. The account number must be new - one already in the system, or recruited by anybody else, is refused.') + '</p>' +
      '<div class="row" style="flex-wrap:wrap;gap:8px;align-items:flex-end">' +
      '<div class="field"><label>' + t('Account number') + ' *</label><input id="rdAcc" maxlength="64"></div>' +
      '<div class="field"><label>' + t('Agent name') + ' *</label><input id="rdName" maxlength="191"></div>' +
      '<div class="field"><label>' + t('Phone') + '</label><input id="rdPhone" maxlength="32" inputmode="tel"></div>' +
      '<div class="field"><label>' + t('Branch') + '</label>' + branchPicker('rdBranch') + '</div>' +
      '<div class="field" style="flex:1;min-width:200px"><label>' + t('Physical location') + ' *</label><input id="rdLoc" maxlength="255" placeholder="' + t('e.g. Sakina, opposite the market') + '"></div>' +
      '<button class="btn" data-action="actRecruit">' + t('Add him') + '</button>' +
      '</div></div>';
  }
  function actRecruit() {
    var v = function (id) { var e = elById(id); return e ? String(e.value).trim() : ''; };
    var body = { acc: v('rdAcc'), name: v('rdName'), phone: v('rdPhone'), branch: v('rdBranch'), location: v('rdLoc') };
    if (!body.acc || !body.name || !body.location) { toast(t('Account number, name and location are needed'), 'warn'); return; }
    api('recruit_direct', { body: body })
      .then(function (r) {
        toast(esc(r.name) + ' ' + t('added to your round'), 'ok');
        ['rdAcc', 'rdName', 'rdPhone', 'rdBranch', 'rdLoc'].forEach(function (id) { var e = elById(id); if (e) e.value = ''; });
        /* show him where he now lives, so the officer sees it worked */
        state._actTab = 'recruits';
        activenessLoad();
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }

  function activenessLoad() {
    var box = elById('actBox'); if (!box) return;
    api('activeness_panel').then(function (d) {
      state._act = d;
      box.innerHTML = activenessHtml(d);
    }).catch(function (e) { box.innerHTML = errBox(e); });
  }
  function activenessHtml(d) {
    var tab = state._actTab || 'sleeping';
    var counts = {
      /* the true total - the list itself stops at 600 */
      sleeping: d.sleepingTotal != null ? d.sleepingTotal : (d.sleeping || []).length,
      waked: (d.waked || []).length,
      recruits: (d.recruits || []).length
    };
    var tabs = [['sleeping', 'Still asleep'], ['waked', 'Woken this month'], ['recruits', 'Brought in']];
    var head = '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">' +
      tabs.map(function (x) {
        return '<button class="' + (tab === x[0] ? 'btn' : 'ghost') + ' mini" data-action="actTab" data-t="' + x[0] + '">' +
          t(x[1]) + ' (' + counts[x[0]] + ')</button>';
      }).join('') + '</div>';
    if (tab === 'waked') return '<div class="panel">' + head + wakedHtml(d) + '</div>';
    if (tab === 'recruits') return '<div class="panel">' + head + recruitsHtml(d) + '</div>';
    var shown = (d.sleeping || []).length;
    var more = counts.sleeping > shown
      ? '<p class="note">' + t('Showing the first') + ' ' + fmt(shown) + ' ' + t('of') + ' ' + fmt(counts.sleeping) + '.</p>' : '';
    return '<div class="panel">' + head + more + sleepingHtml(d) + '</div>';
  }

  /*
   * STILL ASLEEP. Two answers on every row and nothing else to learn: wake
   * him, or say he is not coming back AND why. 'Won't return' is a deletion in
   * all but name, so it never happens on a bare tap - the reason is the record
   * the office is left with.
   */
  function sleepingHtml(d) {
    var canE = d.canEdit;
    var rows = (d.sleeping || []).map(function (a) {
      var gone = !!a.wr_bdo;
      return '<div class="tg-row" style="align-items:flex-start;flex-wrap:wrap">' +
        '<span class="tg-name" style="width:auto;min-width:150px">' + esc(a.name) +
        '<div class="note">' + esc(a.acc) + (a.station ? ' &middot; ' + esc(a.station) : '') +
        (a.phone ? ' &middot; ' + esc(a.phone) : '') + '</div></span>' +
        (a.act_prev === 'ACTIVE' ? '<span class="pill gold">' + t('was active') + '</span>' : '') +
        (gone
          ? '<span class="pill bad">' + t('not coming back') + '</span>' +
            '<span class="note" style="flex:1">' + esc(a.wr_note || '') +
            ' <i>&mdash; ' + esc(a.wr_bdo) + '</i></span>' +
            (canE ? '<button class="ghost mini" data-action="actUndoGone" data-id="' + a.id + '">' + t('Undo') + '</button>' : '')
          : (canE
            ? '<div class="row" style="flex:1;gap:6px;flex-wrap:wrap">' +
              '<button class="btn mini" data-action="actWake" data-id="' + a.id + '" data-name="' + esc(a.name) + '">' + t('Wake him') + '</button>' +
              '<button class="ghost mini" data-action="actGone" data-id="' + a.id + '" data-name="' + esc(a.name) + '">' + t('Not coming back') + '</button>' +
              '</div>'
            : '<span class="note" style="flex:1">' + t('view only') + '</span>')) +
        '</div>';
    }).join('') || '<p class="note">' + t('Nobody is asleep. That is the whole point of the exercise.') + '</p>';
    return rows;
  }

  /*
   * WOKEN. The officer sees THAT a receipt is attached and never the photo -
   * a receipt is evidence about him, and evidence a man can open and re-take
   * is evidence he can tune. Management opens it; he keeps the knowledge that
   * it arrived.
   */
  function wakedHtml(d) {
    var mgr = isManager();
    var rows = (d.waked || []).map(function (w) {
      var proof = Number(w.hasProof)
        ? (mgr
          ? '<button class="ghost mini" data-action="viewProof" data-id="' + w.agent_id + '" data-kpi="active" data-name="' + esc(w.name) + '">' + svg('eye') + ' ' + t('receipt') + '</button>'
          : '<span class="pill dim" title="' + esc(t('The office holds this photo')) + '">' + t('receipt attached') + '</span>')
        : '<span class="pill bad">' + t('no receipt') + '</span>';
      return '<tr><td class="c-name">' + esc(w.name) + '<div class="note">' + esc(w.acc) + '</div></td>' +
        (d.all ? '<td>' + esc(w.bdo) + '</td>' : '') +
        '<td>' + esc(String(w.at || '').slice(0, 16)) + '</td>' +
        '<td>' + esc(w.station || '') + '</td>' +
        '<td>' + proof + '</td></tr>';
    }).join('') || '<tr><td colspan="5" class="note">' + t('Nobody woken yet this month.') + '</td></tr>';
    return '<div class="tablewrap"><table><thead><tr><th>' + t('Agent') + '</th>' +
      (d.all ? '<th>' + t('BDO') + '</th>' : '') +
      '<th>' + t('When') + '</th><th>' + t('Station') + '</th><th>' + t('Receipt') + '</th></tr></thead><tbody>' +
      rows + '</tbody></table></div>';
  }

  /* BROUGHT IN. The other half of activeness, and the reason an acc number is
   * checked against the whole system before it counts for anybody. */
  function recruitsHtml(d) {
    var STAGE = { 1: 'Submitted', 2: 'Audited', 3: 'Approved', 4: 'Paid', 5: 'Full agent' };
    var rows = (d.recruits || []).map(function (r) {
      var done = Number(r.stage) >= 5;
      return '<tr><td class="c-name">' + esc(r.name) + '<div class="note">' + esc(r.branch || '') + '</div></td>' +
        (d.all ? '<td>' + esc(r.bdo) + '</td>' : '') +
        '<td>' + esc(r.phone || '') + '</td>' +
        '<td>' + (r.acc ? esc(r.acc) : '<span class="note">' + t('not yet') + '</span>') + '</td>' +
        '<td><span class="pill ' + (done ? 'ok' : 'gold') + '">' + t(STAGE[r.stage] || String(r.stage)) + '</span></td>' +
        '<td>' + esc(String(r.done_at || r.submitted_at || '').slice(0, 10)) + '</td></tr>';
    }).join('') || '<tr><td colspan="6" class="note">' + t('Nobody brought in yet.') + '</td></tr>';
    return '<div class="tablewrap"><table><thead><tr><th>' + t('Name') + '</th>' +
      (d.all ? '<th>' + t('BDO') + '</th>' : '') +
      '<th>' + t('Phone') + '</th><th>' + t('Acc') + '</th><th>' + t('Stage') + '</th><th>' + t('Date') + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  /* Waking reuses the chip's own path, receipt rule and all - one way to wake
   * an agent in the whole app, not a second one that drifts from it. */
  function actWake(id, name) {
    kpiMark(id, 'active', name, null);
  }
  function actGone(id, name) {
    openModal('<h2>' + svg('alert') + ' ' + t('Not coming back') + ' &mdash; ' + esc(name) + '</h2>' +
      '<p class="note">' + t('What did he say? His own words if he gave them - this is what the office is left with when the agent is gone.') + '</p>' +
      '<textarea id="goneNote" rows="3" style="width:100%" maxlength="255" placeholder="' +
      t('e.g. He has closed the shop and moved to Dodoma. Asked to be removed.') + '"></textarea>' +
      '<div class="row" style="justify-content:space-between;margin-top:12px">' +
      '<button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="btn" data-action="actGoneGo" data-id="' + id + '">' + t('Record it') + '</button></div>');
  }
  function actGoneGo(id) {
    var note = elById('goneNote') ? String(elById('goneNote').value).trim() : '';
    if (!note) { toast(t('Write why he is not coming back'), 'warn'); return; }
    api('wont_return_toggle', { body: { agentId: id, note: note } })
      .then(function () { closeModal(); toast(t('Recorded'), 'ok'); activenessLoad(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function actUndoGone(id) {
    api('wont_return_toggle', { body: { agentId: id } })
      .then(function () { toast(t('Put back on the list'), 'ok'); activenessLoad(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }

  /*
   * HIGH EARNERS NOBODY HAS SERVED, and the officer who holds each one - with
   * a BLANK where nobody does. The blanks are the point: an agent carrying
   * real money with no name against him is invisible in every other report,
   * because every other report starts from somebody's round.
   */
  /*
   * Ask for the band first. The fixed lists (A to E) are offered as one-tap
   * shortcuts, but any two numbers work - the OM's question is often 'who
   * between half a million and a million has nobody been to', which is not
   * one of the lists.
   */
  function heNotServedAsk() {
    var last = state._heRange || {};
    var bands = [['A', '2000001', ''], ['B', '1000001', '2000000'], ['C', '500001', '1000000'],
                 ['D', '100001', '500000'], ['E', '', '100000'], [t('Any'), '', '']];
    openModal('<h2>' + svg('download') + ' ' + t('High earners NOT served') + '</h2>' +
      '<p class="note">' + t('Choose a commission range, or leave a box empty for no limit on that side. Every agent comes with the BDO who holds him - left blank when nobody does - and his physical location.') + '</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' +
      '<div class="field"><label>' + t('Commission from') + '</label>' +
      '<input id="heMin" type="number" min="0" step="1000" value="' + esc(last.min != null ? last.min : '') + '" placeholder="500000"></div>' +
      '<div class="field"><label>' + t('to') + '</label>' +
      '<input id="heMax" type="number" min="0" step="1000" value="' + esc(last.max != null ? last.max : '') + '" placeholder="1000000"></div>' +
      '</div>' +
      '<div class="note" style="margin-top:8px">' + t('Or pick a list') + ':</div>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">' +
      bands.map(function (b) {
        return '<button class="ghost mini" data-action="heNsBand" data-min="' + b[1] + '" data-max="' + b[2] + '">' + esc(b[0]) + '</button>';
      }).join('') + '</div>' +
      '<div class="row" style="justify-content:space-between;margin-top:14px">' +
      '<button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="btn" data-action="heNsGo">' + svg('download') + ' ' + t('Download Excel') + '</button></div>');
  }
  function heNsGo() {
    var lo = elById('heMin') ? String(elById('heMin').value).trim() : '';
    var hi = elById('heMax') ? String(elById('heMax').value).trim() : '';
    /* typed the wrong way round is still a band - put it in order */
    if (lo !== '' && hi !== '' && Number(lo) > Number(hi)) { var sw = lo; lo = hi; hi = sw; }
    state._heRange = { min: lo === '' ? null : lo, max: hi === '' ? null : hi };
    closeModal();
    heNotServedDownload(lo, hi, state._heMonth || '');
  }
  function heRangeLabel(lo, hi) {
    var f = function (v) { return fmt(Number(v)); };
    if (lo == null && hi == null) return t('any commission');
    if (lo == null) return t('up to') + ' ' + f(hi);
    if (hi == null) return f(lo) + ' ' + t('and above');
    return f(lo) + ' - ' + f(hi);
  }
  function heNotServedDownload(lo, hi, month) {
    /* the month comes from whichever screen asked for the list (v2.5) */
    var m = month || state._bdMonth || state.openMonth || curMonth();
    var qs = '&month=' + encodeURIComponent(m) +
      (lo ? '&min=' + encodeURIComponent(lo) : '') + (hi ? '&max=' + encodeURIComponent(hi) : '');
    toast(t('Building the list...'), 'ok');
    api('he_not_served', { qs: qs }).then(function (d) {
      var rows = d.rows || [];
      var range = heRangeLabel(d.min, d.max);
      if (!rows.length) { toast(t('No unserved high earners in') + ' ' + range, 'ok'); return; }
      var sheet = rows.map(function (r) {
        return { 'LIST': r.band, 'Agent': r.name, 'Account': r.acc,
                 'Commission': r.commission || 0,
                 /* said outright, so a blank BDO cell cannot be read as a missing value */
                 'Owned by a BDO': r.bdo ? 'YES' : 'NO',
                 /* blank, deliberately, when no officer holds him */
                 'BDO': r.bdoName || r.bdo || '',
                 'Physical Location': r.location || '',
                 'Phone': r.phone || '', 'Branch': r.branch || '', 'SA Station': r.station || '',
                 'Agent status': r.active || '',
                 'In agent list': r.inSystem ? 'YES' : 'NO' };
      });
      var owned = rows.filter(function (r) { return !!r.bdo; }).length;
      /* the band and the counts travel with the file, so a printed copy still
       * says what it is a list of */
      var about = [
        { 'Item': 'Month', 'Value': d.month },
        { 'Item': 'Commission range', 'Value': range },
        { 'Item': 'High earners not served', 'Value': rows.length },
        { 'Item': 'Owned by a BDO', 'Value': owned },
        { 'Item': 'Owned by nobody', 'Value': rows.length - owned },
        { 'Item': 'With no physical location', 'Value': rows.filter(function (r) { return !r.location; }).length },
        { 'Item': 'Generated', 'Value': d.generatedAt || '' }
      ];
      var tag = (d.min != null ? d.min : 'any') + '-' + (d.max != null ? d.max : 'any');
      /* widths set for print, so the sheet does not come off the printer as
       * eleven slivers of truncated text */
      var W = [5, 28, 14, 12, 9, 22, 30, 14, 16, 12, 11, 8];
      xlSave('high_earners_not_served_' + d.month + '_' + tag + (d.station ? '_' + d.station : ''), [
        xlAuto('Not served', sheet, {
          title: 'HIGH EARNERS NOT SERVED', sub: 'Month: ' + d.month + '   \u00b7   ' + range,
          cols: Object.keys(sheet[0]).map(function (k, i) { return { h: k, w: W[i] }; }),
          cellStyle: function (i, v) {
            return (i === 4 || i === 11) ? { bold: true, color: v === 'NO' ? XLC.red : XLC.green } : null;
          }
        }),
        xlAuto('About', about, { title: 'WHAT THIS LIST IS', freeze: 1 })
      ]);
      toast(rows.length + ' ' + t('high earners not served') + ' (' + range + ')' +
            (d.noBdo ? ' - ' + d.noBdo + ' ' + t('with no BDO') : ''), 'ok');
    }).catch(function (e) { toast(e.message, 'err'); });
  }

  /*
   * WHY THE ROUNDS ARE THE SIZE THEY ARE.
   *
   * Every gate that keeps an agent out of a round is invisible once it has
   * done its work, so a round that looks too small has no explanation on any
   * screen. This asks for the counts and lays them out in the order they
   * apply. It is behind a button because it is several whole-table counts,
   * and nobody needs them on every visit to the agent list.
   */
  function baseDiagHtml() {
    return '<div class="panel"><h2>' + svg('alert') + t('Why the rounds are this size') + '</h2>' +
      '<p class="note">' + t('An agent joins a round when a file names an officer against him, or when somebody serves him - and never without a physical location. This counts what each rule is keeping out.') + '</p>' +
      '<div id="baseDiagBox"><button class="ghost" data-action="baseDiag">' + t('Check now') + '</button></div></div>';
  }
  function baseDiagLoad() {
    var box = elById('baseDiagBox'); if (!box) return;
    box.innerHTML = '<div class="note">' + t('Checking') + '...</div>';
    api('base_diagnosis').then(function (d) { box.innerHTML = baseDiagBody(d); })
      .catch(function (e) { box.innerHTML = errBox(e); });
  }
  function baseDiagBody(d) {
    function line(label, val, note, bad) {
      return '<div class="tg-row"><span class="tg-name" style="width:auto;min-width:210px">' + t(label) + '</span>' +
        '<b style="min-width:70px' + (bad ? ';color:var(--bad)' : '') + '">' + fmt(val || 0) + '</b>' +
        '<span class="note" style="flex:1">' + esc(note) + '</span></div>';
    }
    var drop = (d.inBasePrev || 0) - (d.inBase || 0);
    var per = (d.perBdo || []).map(function (r) {
      return '<span class="pill dim">' + esc(r.bdo) + ': <b>' + fmt(r.n) + '</b></span> ';
    }).join('') || '<span class="note">' + t('nobody holds a round this month') + '</span>';
    var noneNamed = (d.fileRows || 0) > 0 && (d.fileNamed || 0) === 0;
    return line('Agents in the system', d.agentsTotal, t('everything in the agent list')) +
      line('In a round this month', d.inBase, t('this is the number the screens show')) +
      line('In a round last month', d.inBasePrev, String(d.prev || '')) +
      (drop > 0 ? line('Dropped since last month', drop, t('held last month, held by nobody now'), true) : '') +
      line('No physical location', d.noLocation, t('cannot be in any round until somebody captures where they are'), (d.noLocation || 0) > 0) +
      line('Marked will not return', d.wontReturn, t('deliberately left out of every round')) +
      line('Never in any round, ever', d.neverOwned, t('no file has named an officer against them, and nobody has served them'), (d.neverOwned || 0) > 0) +
      line('Named by this month files', d.fileNamed, t('of') + ' ' + fmt(d.fileRows || 0) + ' ' + t('agents the files carry - if this is low, the Assigned BDO column is empty'), noneNamed) +
      '<p class="note" style="margin-top:8px">' + t('Month-start carry') + ': ' +
      (d.carryRan ? '<span class="pill ok">' + t('ran') + '</span>' : '<span class="pill bad">' + t('has not run') + '</span>') +
      ' &middot; ' + t('all-months join') + ': ' +
      (d.joinRan ? '<span class="pill ok">' + t('ran') + '</span>' : '<span class="pill bad">' + t('has not run') + '</span>') + '</p>' +
      '<p class="note">' + t('Per officer') + ': ' + per + '</p>' +
      (noneNamed
        ? '<p class="note" style="color:var(--bad)"><b>' + t('The files this month name an officer against nobody. Until the Assigned BDO column is filled in, a round can only hold the agents that officer personally served.') + '</b></p>'
        : '');
  }

  /*
   * ===================== BRANCHES =====================
   *
   * The office assigns branches; the app follows. One officer per branch,
   * because a branch with two officers cannot answer whose KPI a row is.
   *
   * The list is built from the agents themselves, so a branch that turns up in
   * a file turns up here the same day. A branch left unassigned keeps working
   * exactly as it did, which is what lets the office move one at a time - and
   * why the count of what is still unassigned is on the screen.
   */
  function branchAssignHtml() {
    return '<div class="panel"><h2>' + svg('users') + t('Branches and who holds them') + '</h2>' +
      '<p class="note">' + t('An officer holds a branch, and every agent in it is his - serving, visits, activeness, float and acceleration alike. A branch left blank keeps behaving as it did before.') + '</p>' +
      '<div id="brBox"><button class="ghost" data-action="brLoad">' + t('Show branches') + '</button></div></div>';
  }
  function branchLoad() {
    var box = elById('brBox'); if (!box) return;
    box.innerHTML = '<div class="note">' + t('Loading') + '...</div>';
    api('branches_get').then(function (d) { state._br = d; box.innerHTML = branchBody(d); })
      .catch(function (e) { box.innerHTML = errBox(e); });
  }
  function branchBody(d) {
    var bdos = d.bdos || [];
    var rows = (d.branches || []).map(function (b) {
      var opts = '<option value="">' + t('- nobody -') + '</option>' +
        bdos.map(function (o) {
          return '<option value="' + esc(o.username) + '"' + (o.username === b.bdo ? ' selected' : '') + '>' +
            esc(o.name) + '</option>';
        }).join('');
      return '<tr><td class="c-name">' + esc(b.branch) +
        (b.bdo ? '' : ' <span class="pill gold">' + t('unassigned') + '</span>') + '</td>' +
        '<td>' + fmt(b.agents) + '<div class="note">' + fmt(b.active) + ' ' + t('active') + '</div></td>' +
        '<td><select data-change="brPick" data-branch="' + esc(b.branch) + '">' + opts + '</select></td></tr>';
    }).join('') || '<tr><td colspan="3" class="note">' + t('No branches found on any agent yet.') + '</td></tr>';
    return '<p class="note"><b>' + fmt(d.held || 0) + '</b> ' + t('of') + ' ' + fmt(d.total || 0) + ' ' +
      t('branches assigned') + ' &middot; ' + fmt(d.agentsHeld || 0) + ' ' + t('agents covered') + '</p>' +
      '<div class="tablewrap"><table><thead><tr><th>' + t('Branch') + '</th><th>' + t('Agents') + '</th>' +
      '<th>' + t('Held by') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function branchAssign(branch, bdo) {
    api('branch_assign_save', { body: { branch: branch, bdo: bdo } })
      .then(function (r) {
        var sy = r.sync || {};
        toast(esc(branch) + ' -> ' + (bdo ? esc(bdo) : t('nobody')) +
              ((sy.added || sy.moved) ? ' (' + t('rounds updated') + ')' : ''), 'ok');
        branchLoad();
      })
      .catch(function (e) { toast(e.message, 'err'); branchLoad(); });
  }

  /*
   * WHAT HIS BRANCHES PUT INTO THE MONTH'S COMMISSION.
   *
   * Only appears once the OFFICE has cleared 50% for the month - below that
   * the server sends nothing, because a share handed out in a bad month reads
   * as the app telling him it went well when it did not.
   */
  function branchShareHtml() {
    var b = state.branchShare;
    if (!b || b.pct == null) return '<div id="branchShare"></div>';
    return '<div id="branchShare"><div class="panel" style="border-color:var(--ok);background:rgba(143,209,79,.08)">' +
      '<div class="row" style="align-items:center;gap:14px;flex-wrap:wrap">' +
      '<span style="font-size:30px;font-weight:800;line-height:1;color:var(--ok)">' + b.pct + '%</span>' +
      '<div style="flex:1;min-width:200px">' +
      '<div style="font-size:16px;font-weight:800">' + t('Your branches brought this share of the super-agent commission') + '</div>' +
      '<div class="note">' + esc(b.month || '') + ' &middot; ' + t('the office achieved') + ' ' + b.achievement + '%' +
      ((b.branches || []).length ? ' &middot; ' + esc((b.branches || []).join(', ')) : '') + '</div>' +
      '</div></div></div></div>';
  }
  function paintBranchShare() {
    var el = elById('branchShare'); if (!el) return;
    var tmp = document.createElement('div');
    tmp.innerHTML = branchShareHtml();
    el.parentNode.replaceChild(tmp.firstChild, el);
  }

  function viewAgents(v) {
    var restricted = !can('agents', 'v');
    var perOpts = [20, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === (state.agentPer || 50) ? ' selected' : '') + '>' + n + ' / page</option>';
    }).join('');
    v.innerHTML =
      deployWarning() + '<div id="markOffNote"></div>' +
      '<h1 class="page-title">' + (restricted ? t('All Agents') : t('Agents')) + '</h1>' +
      '<p class="page-sub">' + (restricted
        ? t('Live KPI status - a KPI already done shows who did it, so nobody repeats it. Work on the ones not ready.')
        : t('Master list with live KPI status.')) + '</p>' +
      '<div id="raceBan"></div>' +
      (isManager() ? branchAssignHtml() : '') +
      (isManager() ? baseDiagHtml() : '') +
      '<div class="toolbar fbox' + (state._fboxOpen ? ' open' : '') + '">' +
      '<div class="field"><label>' + t('Search in') + '</label><select data-change="agentField">' +
      [['', t('Everything')], ['acc', 'Account'], ['name', 'Name'], ['phone', 'Phone'], ['branch', 'Branch'], ['location', 'Physical Location']].map(function (o) {
        return '<option value="' + o[0] + '"' + ((state._agentField || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field fbox-keep" style="flex:1;min-width:160px"><label>' + t('Search (live)') + '</label><input id="agentSearch" placeholder="type to search..." value="' + esc(state._agentSearch || '') + '" autocomplete="off"></div>' +
      fboxButton([state._agentField, state._fserved, state._fvisit, state._fapk, state._factive, state._fband, state._faccel].filter(Boolean).length) +
      '<div class="field"><label>Served</label><select data-change="fserved">' +
      '<option value="">' + t('Any') + '</option><option value="yes"' + (state._fserved === 'yes' ? ' selected' : '') + '>Served</option><option value="no"' + (state._fserved === 'no' ? ' selected' : '') + '>Not Served</option></select></div>' +
      '<div class="field"><label>Visit</label><select data-change="fvisit">' +
      '<option value="">' + t('Any') + '</option><option value="yes"' + (state._fvisit === 'yes' ? ' selected' : '') + '>Visit YES</option><option value="no"' + (state._fvisit === 'no' ? ' selected' : '') + '>Visit NO</option></select></div>' +
      '<div class="field"><label>APK</label><select data-change="fapk">' +
      '<option value="">' + t('Any') + '</option><option value="yes"' + (state._fapk === 'yes' ? ' selected' : '') + '>APK YES</option><option value="no"' + (state._fapk === 'no' ? ' selected' : '') + '>APK NO</option></select></div>' +
      '<div class="field"><label>Active</label><select data-change="factive">' +
      '<option value="">' + t('Any') + '</option><option value="active"' + (state._factive === 'active' ? ' selected' : '') + '>Active</option><option value="inactive"' + (state._factive === 'inactive' ? ' selected' : '') + '>Inactive</option>' +
      '<option value="none"' + (state._factive === 'none' ? ' selected' : '') + '>' + t('No status') + '</option></select></div>' +
      '<div class="field"><label>' + t('High-earner list') + '</label><select data-change="fband">' +
      '<option value="">' + t('Any') + '</option>' +
      ['A', 'B', 'C', 'D', 'E', 'F'].map(function (b) {
        return '<option value="' + b + '"' + (state._fband === b ? ' selected' : '') + '>' + t('LIST') + ' ' + b + '</option>';
      }).join('') + '</select></div>' +
      /* transaction acceleration: "still short" comes back least-left first,
       * so the agents nearest their full target are at the top of the list */
      '<div class="field"><label>' + t('Acceleration') + '</label><select data-change="faccel">' +
      [['', t('Any')], ['short', t('Still short - least left first')], ['done', t('Target achieved')],
       ['target', t('Has a target')]].map(function (o) {
        return '<option value="' + o[0] + '"' + ((state._faccel || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>' + t('Show') + '</label><select id="agentPer">' + perOpts + '</select></div>' +
      '<button class="ghost" data-action="agentClear">' + t('Clear') + '</button>' +
      '<div class="spacer"></div><span class="note fbox-keep" id="agentsInfo">Loading...</span></div>' +
      '<div class="panel wide"><div class="tablewrap tall cardwrap"><table class="cardable"><thead><tr><th>Account</th><th>Name</th><th>Phone</th><th>Branch</th><th>Physical Location</th><th>KPIs &mdash; Served / Visit / APK / Active</th>' +
      '</tr></thead><tbody id="agentsBody"></tbody></table></div>' +
      '<div class="row" style="margin-top:12px;align-items:center"><button class="ghost" id="agentsPrev" data-action="prevPage">Prev</button>' +
      '<button class="ghost" id="agentsNext" data-action="nextPage">Next</button></div></div>';
    agentsBodyLoad();
    var s = elById('agentSearch'); if (s && state._agentSearch) s.focus();
  }
  /* OM: every agent in one workbook, ONE SHEET PER BDO. */
  function agentsExportAll() {
    api('agents_export_all').then(function (d) {
      if (!d.rows.length) { toast(t('No agents to export'), 'warn'); return; }
      function sheetRows(list) {
        return list.map(function (r) {
          return { 'Acc name': r.name, 'Acc number': r.acc, 'Phone': r.phone,
                   'Branch': r.branch, 'Physical location': r.location,
                   'High-earner list': r.band, 'BDO': r.bdoName };
        });
      }
      var sub = 'Month: ' + (d.month || '') + '   ' + d.rows.length + ' agents';
      var sheets = [xlAuto('All agents', sheetRows(d.rows), { title: 'EVERY AGENT ON THE BOOKS', sub: sub })];
      var per = {};
      d.rows.forEach(function (r) { (per[r.bdoName || r.bdo] = per[r.bdoName || r.bdo] || []).push(r); });
      var used = { 'all agents': true };
      Object.keys(per).sort().forEach(function (b) {
        var name = String(b).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 28) || 'bdo';
        var base = name, i = 2;
        while (used[name.toLowerCase()]) name = base.slice(0, 25) + ' ' + (i++);
        used[name.toLowerCase()] = true;
        sheets.push(xlAuto(name, sheetRows(per[b]),
          { title: String(b).toUpperCase(), sub: per[b].length + ' agents   Month: ' + (d.month || '') }));
      });
      xlSave('all_agents_' + d.month, sheets);
      toast(d.rows.length + ' ' + t('agents exported - one sheet per BDO'), 'ok');
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  /* ================= THE SLEEPING-AGENT SWEEP =================
   *
   * The inactive list was a list. Everyone could see it, nobody owned any part
   * of it, so it was worked at the edges while the rest slept on. A sweep cuts
   * it into equal shares with one officer's name on each, and asks for an
   * ANSWER on every agent - three answers, no fourth.
   */
  var SWEEP_OUTCOMES = {
    waked:   { label: 'He is awake',            pill: 'ok',   needs: 'photo' },
    never:   { label: 'Not coming back',        pill: 'bad',  needs: 'words' },
    blocked: { label: 'Will come back, but...', pill: 'gold', needs: 'words' }
  };

  /* ---------------- the officer's own share ---------------- */
  function sweepPanelHtml() {
    return '<div class="panel" id="sweepPanel"><h2>' + svg('zap') + t('Sleeping agents given to me') + '</h2>' +
      '<div id="sweepBox"><div class="note">' + t('Loading') + '...</div></div></div>';
  }
  function sweepLoad() {
    var box = elById('sweepBox'); if (!box) return;
    state._swRedo = state._swRedo || {};
    api('sweep_mine').then(function (d) {
      state._sweep = d;
      state._swOpen = null;
      state._swRedo = {};
      var panel = elById('sweepPanel');
      /* No sweep running, or none of it is his: show nothing at all rather
       * than an empty panel that reads like a job he has failed to do. */
      if (!d.sweep || !d.total) { if (panel) panel.style.display = 'none'; return; }
      if (panel) panel.style.display = '';
      box.innerHTML = sweepHtml(d);
    }).catch(function (e) { box.innerHTML = errBox(e); });
  }
  function sweepHtml(d) {
    var pct = d.total ? Math.round(d.done / d.total * 100) : 0;
    var left = d.total - d.done;
    var head = '<p class="note">' + esc(d.sweep.label) + ' &middot; ' + esc(d.sweep.date_from) + ' - ' + esc(d.sweep.date_to) + '</p>' +
      '<div class="tg-row"><span class="tg-name">' + t('Answered') + '</span>' +
      '<div class="bar" style="flex:1"><i class="' + (pct >= 80 ? 'green' : (pct < 50 ? 'red' : '')) + '" style="width:' + pct + '%"></i></div>' +
      '<span class="note" style="min-width:120px">' + d.done + ' / ' + d.total + ' &middot; ' + pct + '%</span></div>' +
      (left ? '<p class="note">' + left + ' ' + t('still to answer for. Every one needs an answer - a visit with no answer is a visit the office cannot see.') + '</p>'
            : '<p class="note"><span class="pill ok">' + t('All answered - nothing left in your share') + '</span></p>');
    var open = state._swOpen || {};
    var rows = (d.items || []).map(function (it) {
      var o = it.outcome ? SWEEP_OUTCOMES[it.outcome] : null;
      var editing = String(open.id) === String(it.id);
      var done = !!it.outcome && !editing && !state._swRedo[it.id];
      var head = '<span class="tg-name" style="width:auto;min-width:150px">' + esc(it.name) +
        '<div class="note">' + esc(it.acc) + (it.station ? ' &middot; ' + esc(it.station) : '') +
        (it.phone ? ' &middot; ' + esc(it.phone) : '') + '</div></span>';
      /* ANSWERED: the answer, the words behind it, and a way back if he got it
       * wrong - a report he cannot correct is a report he will hesitate to
       * make honestly the first time. */
      if (done) {
        return '<div class="tg-row" style="align-items:flex-start;flex-wrap:wrap">' + head +
          '<span class="pill ' + o.pill + '">' + t(o.label) + '</span>' +
          (it.note ? '<span class="note" style="flex:1">' + esc(it.note) + '</span>' : '<span style="flex:1"></span>') +
          (it.proof ? '<span class="pill dim">' + t('photo') + '</span>' : '') +
          '<button class="ghost mini" data-action="swRedo" data-id="' + it.id + '">' + t('Change') + '</button></div>';
      }
      /* WRITING: the box opens in the row itself. No browser prompt - it is
       * cramped on a phone, it loses what he typed if he taps away, and it
       * cannot show him which agent he is answering for. */
      if (editing) {
        var ask = open.outcome === 'never'
          ? t('What did he say? His own words - for example: I have closed the shop and moved, delete me.')
          : t('What is blocking him, and what would clear it?');
        return '<div class="tg-row" style="align-items:flex-start;flex-wrap:wrap;gap:8px">' + head +
          '<div style="flex:1;min-width:220px">' +
          '<div class="note" style="margin-bottom:4px">' + esc(ask) + '</div>' +
          '<textarea id="swNote" rows="2" style="width:100%" maxlength="500">' + esc(it.note || '') + '</textarea>' +
          '<div class="row" style="gap:6px;margin-top:6px">' +
          '<button class="btn mini" data-action="swSave" data-id="' + it.id + '">' + t('Save answer') + '</button>' +
          '<button class="ghost mini" data-action="swCancel">' + t('Cancel') + '</button></div></div></div>';
      }
      return '<div class="tg-row" style="align-items:flex-start;flex-wrap:wrap">' + head +
        '<div class="row" style="flex:1;gap:6px;flex-wrap:wrap">' +
        '<button class="btn mini" data-action="swAnswer" data-id="' + it.id + '" data-o="waked" data-name="' + esc(it.name) + '">' + t('He is awake') + '</button>' +
        '<button class="ghost mini" data-action="swAnswer" data-id="' + it.id + '" data-o="never">' + t('Not coming back') + '</button>' +
        '<button class="ghost mini" data-action="swAnswer" data-id="' + it.id + '" data-o="blocked">' + t('Blocked') + '</button>' +
        '</div></div>';
    }).join('');
    return head + rows;
  }

  /*
   * ONE AGENT, ONE ANSWER.
   *
   * 'He is awake' opens the camera, because that is the answer that flatters
   * the officer and the one the office would otherwise take on trust. The
   * other two open a box for words, because the words ARE the answer - what
   * the agent actually said, or what is in the way and what would clear it.
   */
  function sweepAnswer(id, outcome, name) {
    var spec = SWEEP_OUTCOMES[outcome]; if (!spec) return;
    if (spec.needs === 'photo') { sweepPhoto(id, name); return; }
    state._swOpen = { id: id, outcome: outcome };
    elById('sweepBox').innerHTML = sweepHtml(state._sweep);
    var ta = elById('swNote'); if (ta) { ta.focus(); ta.selectionStart = ta.value.length; }
  }
  function sweepSave(id) {
    var ta = elById('swNote');
    var note = ta ? String(ta.value).trim() : '';
    if (!note) { toast(t('Write what he told you - that sentence is the whole answer'), 'warn'); if (ta) ta.focus(); return; }
    sweepSend({ itemId: id, outcome: (state._swOpen || {}).outcome, note: note });
  }
  function sweepCancel() {
    state._swOpen = null;
    elById('sweepBox').innerHTML = sweepHtml(state._sweep);
  }
  function sweepPhoto(id, name) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.capture = 'environment';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var fr = new FileReader();
      /* The photo IS the answer here; anything he wants to add he can add by
       * pressing Change afterwards. Stopping him for an optional sentence
       * between taking the photo and it being saved is how photos get lost. */
      fr.onload = function (e) {
        sweepSend({ itemId: id, outcome: 'waked', proof: e.target.result, note: '' });
      };
      fr.readAsDataURL(f);
    };
    inp.click();
  }
  function sweepSend(body) {
    api('sweep_report', { body: body })
      .then(function () { toast(t('Answer recorded'), 'ok'); sweepLoad(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /* Correcting an answer just puts the three buttons back on that row - the
   * same choice he had the first time, in the same place. */
  function sweepRedo(id) {
    state._swRedo[id] = true;
    state._swOpen = null;
    elById('sweepBox').innerHTML = sweepHtml(state._sweep);
  }

  /* ---------------- what the office sees ---------------- */
  function sweepAdminHtml() {
    return '<div class="panel"><h2>' + svg('users') + t('Sleeping-agent sweep') + '</h2>' +
      '<p class="note">' + t('Share every sleeping agent out equally, one week at a time, and ask for an answer on each one. Agents already answered for are left out of the next round, so the list shrinks until it is finished.') + '</p>' +
      '<div id="swAdminBox"><div class="note">' + t('Loading') + '...</div></div></div>';
  }
  function sweepAdminLoad(id) {
    var box = elById('swAdminBox'); if (!box) return;
    api('sweep_progress', { qs: id ? '&id=' + id : '' }).then(function (d) {
      state._swAdmin = d;
      box.innerHTML = sweepAdminBody(d);
    }).catch(function (e) { box.innerHTML = errBox(e); });
  }
  function sweepAdminBody(d) {
    var canE = can('agents', 'e');
    var opener = canE
      ? '<div class="row" style="align-items:flex-end;flex-wrap:wrap;gap:8px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:10px">' +
        '<div class="field"><label>' + t('From') + '</label><input id="swFrom" type="date"></div>' +
        '<div class="field"><label>' + t('To') + '</label><input id="swTo" type="date"></div>' +
        '<div class="field"><label>' + t('Name (optional)') + '</label><input id="swLabel" placeholder="' + t('e.g. Sweep week 1') + '"></div>' +
        '<button class="btn" data-action="swCreate">' + t('Share the sleeping agents out') + '</button></div>'
      : '';
    if (!d.sweep) return opener + '<p class="note">' + t('No sweep has been run yet.') + '</p>';
    var sw = d.sweep;
    var picker = (d.sweeps || []).length > 1
      ? '<div class="field"><label>' + t('Sweep') + '</label><select id="swPick" data-change="swPick">' +
        d.sweeps.map(function (x) {
          return '<option value="' + x.id + '"' + (String(x.id) === String(sw.id) ? ' selected' : '') + '>' +
            esc(x.label) + ' (' + esc(x.date_from) + ') ' + (x.status === 'OPEN' ? '&bull;' : '') + '</option>';
        }).join('') + '</select></div>'
      : '';
    var tot = 0, ans = 0, wk = 0, nv = 0, bl = 0, td = 0;
    (d.rows || []).forEach(function (r) {
      tot += Number(r.total) || 0; ans += Number(r.answered) || 0; wk += Number(r.waked) || 0;
      nv += Number(r.never_back) || 0; bl += Number(r.blocked) || 0; td += Number(r.today) || 0;
    });
    var rows = (d.rows || []).map(function (r) {
      var a = Number(r.answered) || 0, n = Number(r.total) || 0;
      var pct = n ? Math.round(a / n * 100) : 0;
      return '<tr><td class="c-name">' + esc(r.name || r.bdo) + '<div class="note">' + esc(r.bdo) + '</div></td>' +
        '<td>' + a + ' / ' + n + '<div class="bar" style="width:90px"><i class="' + (pct >= 80 ? 'green' : (pct < 50 ? 'red' : '')) + '" style="width:' + pct + '%"></i></div></td>' +
        '<td><span class="pill ok">' + (Number(r.waked) || 0) + '</span></td>' +
        '<td><span class="pill bad">' + (Number(r.never_back) || 0) + '</span></td>' +
        '<td><span class="pill gold">' + (Number(r.blocked) || 0) + '</span></td>' +
        '<td><b>' + (Number(r.today) || 0) + '</b></td></tr>';
    }).join('') || '<tr><td colspan="6" class="note">' + t('Nobody has been given anything yet.') + '</td></tr>';
    var days = (d.byDay || []).map(function (x) {
      return '<span class="pill dim">' + esc(x.d) + ': <b>' + x.n + '</b></span> ';
    }).join('') || '<span class="note">' + t('nothing answered yet') + '</span>';
    return opener +
      '<div class="row" style="align-items:flex-end;flex-wrap:wrap;gap:8px;margin-bottom:8px">' + picker +
      '<div class="spacer"></div>' +
      (canE && sw.status === 'OPEN' ? '<button class="ghost" data-action="swClose" data-id="' + sw.id + '">' + t('Close this sweep') + '</button>' : '') +
      '</div>' +
      '<p class="note">' + esc(sw.label) + ' &middot; ' + esc(sw.date_from) + ' - ' + esc(sw.date_to) +
      ' &middot; ' + (sw.status === 'OPEN' ? '<span class="pill fire">' + t('running') + '</span>' : '<span class="pill dim">' + t('closed') + '</span>') +
      ' &middot; <b>' + ans + '</b> / ' + tot + ' ' + t('answered') + ' &middot; ' + t('today') + ': <b>' + td + '</b></p>' +
      '<p class="note">' + t('Answered per day') + ': ' + days + '</p>' +
      '<div class="tablewrap"><table><thead><tr><th>' + t('BDO') + '</th><th>' + t('Answered') + '</th>' +
      '<th>' + t('Awake') + '</th><th>' + t('Not coming back') + '</th><th>' + t('Blocked') + '</th><th>' + t('Today') + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function sweepCreate() {
    var from = elById('swFrom').value, to = elById('swTo').value;
    if (!from || !to) { toast(t('Give the week both dates'), 'warn'); return; }
    if (!window.confirm(t('Share every sleeping agent out equally between the active BDOs?'))) return;
    api('sweep_create', { body: { from: from, to: to, label: elById('swLabel').value } })
      .then(function (r) {
        toast(r.agents + ' ' + t('agents shared between') + ' ' + r.bdos + ' ' + t('BDOs'), 'ok');
        sweepAdminLoad(r.id);
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function sweepClose(id) {
    if (!window.confirm(t('Close this sweep? Officers can no longer answer on it.'))) return;
    api('sweep_close', { body: { id: id } })
      .then(function () { toast(t('Sweep closed'), 'ok'); sweepAdminLoad(id); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /* The whole sweep as a workbook: every agent, his answer in full, and the
   * officer who gave it - one sheet for everything, one sheet per officer, so
   * the OM can hand a man his own page without cutting the file up. */
  function sweepExport(id) {
    api('sweep_export', { qs: '&id=' + id }).then(function (d) {
      if (!(d.rows || []).length) { toast(t('Nothing to export yet'), 'warn'); return; }
      var OUT = { waked: 'Awake', never: 'Not coming back', blocked: 'Blocked', '': 'NO ANSWER YET' };
      function shape(r) {
        return {
          'Agent account': r.acc, 'Agent': r.agent, 'Phone': r.phone, 'Branch': r.branch,
          'SA Station': r.station, 'Physical location': r.physical_location,
          'BDO username': r.bdo, 'BDO name': r.bdo_name || '', 'BDO station': r.bdo_station || '',
          'Answer': OUT[r.outcome] || r.outcome,
          'What he said / what is blocking': r.note,
          'Receipt photo': r.proof ? 'YES' : '',
          'Answered at': r.done_at || ''
        };
      }
      var span = (d.sweep.date_from || '') + (d.sweep.date_to ? '  to  ' + d.sweep.date_to : '');
      /* an answer still missing is the whole point of the sheet, so it is red */
      function paint(i, v) {
        if (i !== 9) return null;
        return { color: v === 'NO ANSWER YET' ? XLC.red : (v === 'Awake' ? XLC.green : XLC.purple), bold: true };
      }
      var sheets = [xlAuto('All', d.rows.map(shape),
        { title: 'ACTIVENESS SWEEP', sub: span, cellStyle: paint })];
      var per = {};
      d.rows.forEach(function (r) { (per[r.bdo] = per[r.bdo] || []).push(r); });
      Object.keys(per).forEach(function (b) {
        sheets.push(xlAuto(String(b).slice(0, 28), per[b].map(shape),
          { title: String(b).toUpperCase(), sub: span, cellStyle: paint }));
      });
      xlSave('sweep_' + (d.sweep.date_from || ''), sheets);
      toast(d.rows.length + ' ' + t('rows exported'), 'ok');
    }).catch(function (e) { toast(e.message, 'err'); });
  }

  function locExport() {
    api('agents_location_export').then(function (d) {
      if (!d.count) { toast('No agents with a physical location yet', 'warn'); return; }
      var rows = d.items.map(function (a) {
        return { 'Agent Account': a.acc, 'Agent Name': a.name, 'Phone': a.phone, 'Branch': a.branch,
                 'Station': a.station, 'Physical Location': a.physical_location,
                 'Last Served By': a.last_served_by || '', 'Last Served At': a.last_served_at || '' };
      });
      xlOne('Agents with location', rows, 'agents_with_locations_' + new Date().toISOString().slice(0, 10),
            { title: 'AGENTS WITH A PHYSICAL LOCATION' });
      toast(fmt(d.count) + ' agents exported', 'ok');
    }).catch(function (e) { toast(e.message, 'err'); });
  }

  /* ---------------- my base (BDO): KPI chips + weighted score ---------------- */
  var KPI_CHIPS = [
    { key: 'served', label: 'Served' },
    { key: 'visit', label: 'Visit' },
    { key: 'apk', label: 'APK' },
    { key: 'active', label: 'Active' }
  ];
  /* ---------------- one officer's weighted score, MONTH BY MONTH ----------------
   * The live score answers "how is he doing". This answers "which way is he
   * going", which is the question an appraisal actually turns on and the one
   * that was being argued from memory because the app only ever showed the
   * month it was standing in.
   *
   * A month with no targets shows no score rather than 0 - nobody scored zero,
   * the OM simply never set a target, and it is left out of the average.
   */

  function scoreHistoryLoad(boxId, bdo) {
    var box = elById(boxId); if (!box) return;
    box.innerHTML = '<div class="note">' + t('Loading') + '...</div>';
    api('bdo_score_history', { qs: bdo ? '&bdo=' + encodeURIComponent(bdo) : '' })
      .then(function (d) { box.innerHTML = scoreHistoryHtml(d); })
      .catch(function (e) { box.innerHTML = errBox(e); });
  }
  function scoreHistoryHtml(d) {
    var rows = d.rows || [];
    if (!d.monthsScored) {
      return '<p class="note">' + t('No month has targets set yet, so there is nothing to average.') + '</p>';
    }
    var prev = null;
    var body = rows.map(function (r) {
      var trend = '';
      if (r.score != null) {
        if (prev != null) {
          var diff = r.score - prev;
          trend = diff > 0 ? '<span class="pill ok">+' + diff + '</span>'
                : diff < 0 ? '<span class="pill bad">' + diff + '</span>'
                : '<span class="pill dim">=</span>';
        }
        prev = r.score;
      }
      return '<tr><td>' + esc(r.month) +
        (r.status && r.status !== 'CLOSED' ? ' <span class="pill dim">' + esc(r.status) + '</span>' : '') + '</td>' +
        '<td>' + (r.score == null
          ? '<span class="pill dim">' + t('no targets set') + '</span>'
          : flagPill(r.flag, r.score)) + '</td>' +
        '<td>' + trend + '</td></tr>';
    }).join('');
    return '<div class="grid cards" style="margin-bottom:10px">' +
      card('percent', t('Average achieved'), d.average + '%',
           fmt(d.monthsScored) + ' ' + t('months measured')) +
      card('check', t('Best month'), d.best + '%', '') +
      card('alert', t('Lowest month'), d.worst + '%', '') +
      '</div>' +
      '<div class="tablewrap"><table><thead><tr><th>' + t('Month') + '</th><th>' + t('Weighted score') +
      '</th><th>' + t('Change') + '</th></tr></thead><tbody>' + body + '</tbody></table></div>';
  }
  function flagPill(flag, score) {
    if (score == null) return '<span class="pill dim">no targets yet</span>';
    if (flag === 'red') return '<span class="pill bad">' + score + '% &mdash; BELOW 50</span>';
    if (flag === 'excellent') return '<span class="pill ok">' + score + '% &mdash; EXCELLENT</span>';
    return '<span class="pill gold">' + score + '%</span>';
  }
  /* THE weighted leaderboard. Written once and called from everywhere it is
   * needed: the BDO's own standing panel and the OM's Reports page. Two copies
   * of this table is how the app ended up with three different rankings of the
   * same people. `me` bolds the reader's own row. */
  function weightedBoard(wrk, compact) {
    var rows = (wrk && wrk.rows) || [];
    if (!rows.length) return '<div class="note">' + t('No targets set yet.') + '</div>';
    var mine = state.user && state.user.username;
    return '<div class="tablewrap"' + (compact ? '' : ' style="margin-top:6px"') + '><table><thead><tr><th>#</th><th>BDO</th>' +
      '<th>' + t('Weighted score') + '</th></tr></thead><tbody>' +
      rows.map(function (r, i) {
        return '<tr' + (r.bdo === mine ? ' style="font-weight:800"' : '') + '>' +
          '<td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td>' + flagPill(r.flag, r.score) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  /* office key -> the per-agent mark it is scored from, so the bars can be
   * filtered by the same list the chips use */
  var BAR_MARK = { serving: 'served', visits: 'visit', apk: 'apk', activeness: 'active' };
  function perfBars(kpis) {
    /* loop variable must not be `t` - it would shadow the t() translator */
    var live = state.activeKpis;
    return TARGET_DEFS.map(function (def) {
      var k = kpis[def.key]; if (!k) return '';
      /* float has no per-agent mark and is always in play; the rest follow the
       * month's set-up */
      var mark = BAR_MARK[def.key];
      if (mark && live && live.length && live.indexOf(mark) < 0) return '';
      /* negative = going backwards; clamp the width so it never paints full */
      var raw = k.pct == null ? null : k.pct;
      var neg = raw !== null && raw < 0;
      var pct = raw == null ? 0 : Math.max(0, Math.min(100, raw));
      var cls = raw == null ? '' : (raw < 50 ? ' red' : (raw >= 80 ? ' green' : ''));
      return '<div class="tg-row"><span class="tg-ic">' + svg(def.icon) + '</span>' +
        '<span class="tg-name">' + esc(def.label) + ' <span class="note">(' + k.weight + '%)</span></span>' +
        '<div class="bar' + (neg ? ' neg' : '') + '" style="flex:1"><i class="' + cls + '" style="width:' + pct + '%"></i></div>' +
        '<span class="tg-meta">' + fmt(k.actual) + ' / ' + fmt(k.target) +
          /* activeness is a net, so show both halves: a bare -5 is a number he
             cannot check, and the one figure he will argue about */
          (k.lost ? '<br><span class="note">' + fmt(k.waked) + ' ' + t('woken') +
                    ' &minus; ' + fmt(k.lost) + ' ' + t('slept') + '</span>' : '') +
          '</span>' +
        '<span class="tg-pct' + (neg ? ' bad' : '') + '">' + (raw == null ? '-' : raw + '%') +
        (neg ? ' <span class="pill bad">' + t('GOING BACKWARDS') + '</span>' : '') + '</span></div>';
    }).join('');
  }
  /* KPI chips for one agent: done -> who did it (locked); open -> markable. */
  /* the activeness specialist works ONLY on waking + recruiting */
  function isSpecial() { return state.user && state.user.specialty === 'activeness'; }
  function kpiChips(a, editable) {
    var isOM = isManager();
    /* A KPI the OM switched off for this month did not exist that month, so no
     * chip is drawn for it - the server refuses the mark anyway, and offering
     * a button that will be rejected is worse than not offering it. */
    var live = state.activeKpis;
    var list = isSpecial() ? KPI_CHIPS.filter(function (c) { return c.key === 'active'; }) : KPI_CHIPS;
    if (live && live.length) list = list.filter(function (c) { return live.indexOf(c.key) >= 0; });
    return list.map(function (c) { return kpiChip(a, c, editable, isOM); }).join('') + wontReturnBtn(a);
  }
  /* Specialist info line: last transaction, days inactive, last month vs now.
   * The WON'T RETURN badge itself is for everyone - now that any BDO can set it,
   * every BDO must be able to see it, or two of them walk to the same closed
   * shop. Only the dormancy detail below stays specialist-only. */
  function actInfoHtml(a) {
    var wr = a.wontReturn ? ' <span class="pill bad">' + t('WON\'T RETURN') + '</span>' : '';
    if (!isSpecial()) return wr;
    var days = '';
    if (a.lastTx) {
      var diff = Math.floor((Date.now() - new Date(a.lastTx + 'T00:00:00').getTime()) / 86400000);
      if (diff >= 0) days = diff + ' ' + t('days ago');
    }
    return '<div class="note">' + t('Last tx') + ': ' + (a.lastTx ? esc(a.lastTx) + (days ? ' (' + days + ')' : '') : '-') +
      ' &middot; ' + t('Last month') + ': ' + (a.actPrev || '-') + ' &middot; ' + t('Now') + ': ' + (a.actStatus || '-') + wr + '</div>';
  }
  /* Mark/unmark "agent confirmed he will NOT return to work".
   * EVERY BDO gets this, not only the activeness specialist: any of them can
   * walk up to a dormant agent and be told he has closed shop, and that fact is
   * worth recording whoever hears it. The server has always allowed it
   * (wont_return_toggle only asks for mybase:e) - the button was the only thing
   * hiding it from general BDOs. */
  function wontReturnBtn(a) {
    if (!can('mybase', 'e')) return '';
    if (a.wontReturn) {
      return ' <button class="kchip todo" data-action="wontReturn" data-id="' + a.id + '" data-name="' + esc(a.name) + '" data-marked="1">' + t('Undo won\'t-return') + '</button>';
    }
    if (a.actStatus !== 'INACTIVE') return '';
    return ' <button class="kchip todo" data-action="wontReturn" data-id="' + a.id + '" data-name="' + esc(a.name) + '">' + t('Won\'t return') + '</button>';
  }
  function doneChip(a, c, mark, isOM) {
    var lbl = c.key === 'active' ? 'Active' : (c.key === 'visit' ? 'Visit YES' : (c.key === 'apk' ? 'APK YES' : c.label));
    var mine = state.user && mark.by === state.user.username;
    /* OM overturns ANY tick; a BDO overturns his OWN live mark, or claims an
     * UNCLAIMED one - never a fellow BDO's mark.
     * "partners" and "unassigned" are not colleagues: both mean the file listed
     * a positive result with NO BDO named. A BDO who actually did that work can
     * take it over, and the normal reconciliation still checks his claim against
     * the file, so he cannot take credit the file does not support. */
    var orphan = (mark.by === 'unassigned' || mark.by === 'partners');
    var reversible = isOM || (!mark.flag && ((mine && mark.src === 'bdo') || (orphan && can('mybase', 'e'))));
    var xTitle = orphan ? t('Nobody was named in the file - take this over if you did it') : 'Reverse this mark';
    var x = reversible ? ' <button class="kchip-x" title="' + xTitle + '" aria-label="Reverse this mark" data-action="kpiUnmark" data-id="' + a.id + '" data-kpi="' + c.key + '">&times;</button>' : '';
    /* wake came with a receipt photo or a typed commitment - anyone can open it */
    var pr = ((c.key === 'active' || c.key === 'served') && mark.proof)
      /* Only management opens a receipt. An officer sees that one is attached -
       * the dot below - and never the photo: evidence a man can open, check and
       * re-take is evidence he can tune. */
      ? (isManager()
        ? ' <button class="kchip-x" title="View proof" aria-label="View proof" data-action="viewProof" data-id="' + a.id + '" data-kpi="' + c.key + '" data-name="' + esc(a.name) + '" data-note="' + esc(mark.note || '') + '">' + svg('eye') + '</button>'
        : ' <span class="pill dim" title="' + esc(t('The office holds this photo')) + '">&bull;</span>') : '';
    /* A flag QUERIES the mark, it does not cancel it. The tick stays; a small
     * marker carries the state so a queried agent never reads as "not done". */
    var fl = '';
    if (mark.flag === 'OPEN') fl = ' <span class="kflag" title="' + esc(t('The performance file did not back this - awaiting the BDO answer')) + '">!</span>';
    else if (mark.flag === 'DISPUTED') fl = ' <span class="kflag ok" title="' + esc(t('Flagged - the BDO says he did it')) + '">!</span>';
    else if (mark.flag === 'CONFIRMED') fl = ' <span class="kflag warn" title="' + esc(t('Flagged - the BDO agreed with the file')) + '">!</span>';
    /* WHERE THIS MARK CAME FROM. A BDO seeing "Active - partners" with no idea
     * why now gets the answer in the tooltip: the exact file and the moment it
     * was imported, or the moment the colleague ticked it in the field. */
    var prov = mark.src === 'upload'
      ? t('From the performance file') + (mark.file ? ' "' + mark.file + '"' : '') +
        (mark.fileAt ? ' ' + t('uploaded') + ' ' + mark.fileAt : '') +
        (mark.by === 'partners' ? ' - ' + t('no BDO was named on that row') : '')
      : t('Ticked in the field by') + ' ' + mark.by + (mark.at ? ' ' + t('at') + ' ' + mark.at : '');
    return '<span class="kchip done' + (mine ? ' mine' : '') + (mark.flag ? ' queried' : '') + '" title="' + esc(prov) + '">' +
      esc(lbl) + ' &#10003; <small>' + esc(mark.by) + '</small>' +
      (mark.src === 'upload' ? ' <small class="ksrc" title="' + esc(prov) + '">' + t('file') + '</small>' : '') +
      fl + pr + x + '</span>';
  }
  function todoChip(a, c, label) {
    return '<button class="kchip todo" data-action="kpiMark" data-id="' + a.id + '" data-kpi="' + c.key + '" data-name="' + esc(a.name) + '">' + esc(label || c.label) + '</button>';
  }
  function kpiChip(a, c, editable, isOM) {
    var mark = a.kpi && a.kpi[c.key];
    if (c.key === 'active' && !mark) {
      /* ONLY a real ACTIVE status shows the green tick. INACTIVE and unknown
       * both read "Inactive (wake up)" - an orange "Active" button was
       * misleading (it looked like a claim), so it is gone.
       *
       * At the turn of the month the status is CARRIED from the month that
       * ended: an agent woken then is active now, and only those who finished
       * dormant need waking. Say which of the two it is, because "active
       * because we woke him in July" and "active because this month's file says
       * so" are different facts and the OM should not have to guess. */
      if (a.actStatus === 'ACTIVE') {
        return '<span class="kchip done" title="' + esc(a.actFromFile
          ? t('Active - confirmed by this month\'s file')
          : t('Active - carried from last month; no file has covered him yet this month')) + '">Active &#10003;' +
          (a.actFromFile ? '' : ' <small class="ksrc">' + t('carried') + '</small>') + '</span>';
      }
      /* NO STATUS IS NOT INACTIVE (v1.95). The file left his cell blank, and
       * calling him dormant sent officers to wake a man nobody said was asleep.
       * He can still be marked woken - the same proof is asked for. */
      if (!a.actStatus) {
        return editable ? todoChip(a, c, t('No status')) : '<span class="kchip off">' + t('No status') + '</span>';
      }
      return editable ? todoChip(a, c, 'Inactive - wake up') : '<span class="kchip bad-off">Inactive (wake up)</span>';
    }
    if (c.key === 'visit' && !mark) {
      /* reads as NO until the BDO taps + confirms it to YES */
      return editable ? todoChip(a, c, 'Visit NO') : '<span class="kchip off">Visit NO</span>';
    }
    if (c.key === 'served' && !mark) {
      return editable ? todoChip(a, c, 'Not Served') : '<span class="kchip off">Not Served</span>';
    }
    if (c.key === 'apk' && !mark) {
      return editable ? todoChip(a, c, 'APK NO') : '<span class="kchip off">APK NO</span>';
    }
    if (mark) return doneChip(a, c, mark, isOM);
    return editable ? todoChip(a, c) : '<span class="kchip off">' + esc(c.label) + '</span>';
  }
  /* ---------------- MY AGENT BASE ----------------
   * ONLY the agents he actually served this month (location captured). This is
   * his "these are mine" list: he finishes the remaining KPIs right here, and
   * every row is labelled with its high-earner list so he can chase value
   * first. Anything not yet served lives on the Agents tab. */
  function viewMyBase(v) {
    Promise.all([api('base', { qs: state.month ? '&month=' + state.month : '' })]).then(function (rr) {
      var d = rr[0];
      state.month = d.month;
      if (d.activeKpis) state.activeKpis = d.activeKpis;
      if (d.branches) state._myBranches = d.branches;
      if (d.accelClaimsOpen != null) state.accelOpen = !!d.accelClaimsOpen;
      var editable = can('mybase', 'e') && d.monthStatus === 'OPEN';
      /* NEW = agents the monthly database file brought in that nobody owns yet.
       * He serves one and it joins his round, so this is where his base grows. */
      /* an officer who holds a branch sees that branch and nothing else (v1.95) */
      var holdsBranch = (d.branches || []).length > 0;
      var showNew = state._baseNew === '1' && !holdsBranch;
      var all = showNew ? (d.unclaimed || []) : (d.agents || []);
      var q = (state._baseSearch || '').toLowerCase();
      var fb = state._baseBand || '';
      /* KPI filters: "who still needs a visit?" is one tap */
      var fk = state._baseKpi || '';
      function kpiDone(a, key) {
        if (key === 'active') return a.actStatus === 'ACTIVE' || !!(a.kpi && a.kpi.active);
        return !!(a.kpi && a.kpi[key]);
      }
      /* Extra switches so he can cut his round the way he actually works it:
       * still-to-serve, missing location, which branch, and how to sort. */
      var fs = state._baseServed || '';        /* '' | 'yes' | 'no'            */
      var fl = state._baseLoc || '';           /* '' | 'has' | 'missing'       */
      var fbr = state._baseBranch || '';       /* branch name                  */
      var fld = state._baseField || '';        /* which column the text hits   */
      var fac = state._baseAccel || '';        /* '' | 'short' | 'done' | 'target' */
      var so = state._baseSort || (fac ? 'accel' : 'band'); /* band | name | branch | todo | accel */

      function fieldText(a) {
        if (fld === 'name') return a.name || '';
        if (fld === 'acc') return a.acc || '';
        if (fld === 'phone') return a.phone || '';
        if (fld === 'branch') return a.branch || '';
        if (fld === 'location') return a.physical_location || '';
        return (a.name || '') + ' ' + (a.acc || '') + ' ' + (a.phone || '') + ' ' +
               (a.branch || '') + ' ' + (a.physical_location || '') + ' LIST' + (a.band || 'F');
      }
      function todoCount(a) {
        var n = 0;
        ['served', 'visit', 'apk', 'active'].forEach(function (k) { if (!kpiDone(a, k)) n++; });
        return n;
      }
      var list = all.filter(function (a) {
        if (fb && (a.band || 'F') !== fb) return false;
        if (fs) { var done = kpiDone(a, 'served'); if (done !== (fs === 'yes')) return false; }
        if (fl === 'missing' && (a.physical_location || '').trim() !== '') return false;
        if (fl === 'has' && (a.physical_location || '').trim() === '') return false;
        if (fbr && (a.branch || '') !== fbr) return false;
        if (fac === 'target' && !a.accel) return false;
        if (fac === 'short' && !(a.accel && !a.accel.done)) return false;
        if (fac === 'done' && !(a.accel && a.accel.done)) return false;
        if (fk) {
          var parts = fk.split(':');           /* e.g. "visit:no" */
          /* activeness has three answers - active, inactive, and no status:
           * a blank in the file is not a dormant agent (v1.95) */
          if (fk === 'active:no') { if (a.actStatus !== 'INACTIVE') return false; }
          else if (fk === 'active:none') { if (a.actStatus !== '') return false; }
          else if (kpiDone(a, parts[0]) !== (parts[1] === 'yes')) return false;
        }
        if (!q) return true;
        return fieldText(a).toLowerCase().indexOf(q) >= 0;
      });
      var BANDORD = { A: 0, B: 1, C: 2, D: 3, E: 4, F: 5 };
      /* ACCELERATION ORDER: still short first, least left at the top - the
       * agents closest to their full target are the quickest wins - then the
       * ones who achieved it, then the ones with no target at all */
      function accelKey(a) {
        if (!a.accel) return [2, 0];
        return a.accel.done ? [1, 0] : [0, a.accel.left];
      }
      list.sort(function (x, y) {
        if (so === 'accel') {
          var kx = accelKey(x), ky = accelKey(y);
          return (kx[0] - ky[0]) || (kx[1] - ky[1]) || (x.name || '').localeCompare(y.name || '');
        }
        if (so === 'name') return (x.name || '').localeCompare(y.name || '');
        if (so === 'branch') return (x.branch || '').localeCompare(y.branch || '') || (x.name || '').localeCompare(y.name || '');
        if (so === 'todo') return todoCount(y) - todoCount(x) || (x.name || '').localeCompare(y.name || '');
        return (BANDORD[x.band || 'F'] - BANDORD[y.band || 'F']) || (x.name || '').localeCompare(y.name || '');
      });
      var rows = list.map(function (a) {
        return '<tr' + accelRowCls(a) + '><td class="c-level">' + bandPill(a.band) + '</td>' +
          '<td class="c-name">' + esc(a.name) + '<div class="note">' + esc(a.acc) + '</div>' + actInfoHtml(a) + '</td>' +
          '<td class="c-meta" data-l="phone">' + telHtml(a.phone) + '</td>' +
          '<td class="c-meta" data-l="location">' + locCellHtml(a) + '</td>' +
          '<td class="c-meta" data-l="branch">' + esc(a.branch || '-') + '</td>' +
          '<td class="c-kpis"><div class="kchips">' + kpiChips(a, editable) + accelChip(a) + accelClaimHtml(a, editable) + '</div></td></tr>';
      }).join('') || '<tr><td colspan="6">' + emptyState('phone', t('Nothing here yet'),
        all.length ? t('No agent matches these filters - clear them to see your whole round.')
                   : t('Agents join this list the moment you serve them on the Agents tab.')) + '</td></tr>';

      /* how many of each high-earner list he already owns */
      var byBand = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
      all.forEach(function (a) { byBand[a.band || 'F']++; });
      /* branches actually present in his round - no point offering the rest */
      var branches = [];
      all.forEach(function (a) { if (a.branch && branches.indexOf(a.branch) < 0) branches.push(a.branch); });
      branches.sort();
      var bandChips = ['A', 'B', 'C', 'D', 'E', 'F'].map(function (b) {
        if (!byBand[b]) return '';
        return '<button class="role-chip' + (fb === b ? ' active' : '') + '" data-action="baseBand" data-b="' + b + '">' +
          t('LIST') + ' ' + b + ' <b>' + byBand[b] + '</b></button>';
      }).join('') + (fb ? '<button class="role-chip" data-action="baseBand" data-b="">' + t('All') + '</button>' : '');

      v.innerHTML =
        '<h1 class="page-title">' + t('My Agent Base') + '</h1>' +
        '<p class="page-sub">' + esc(monthWords(d.month)) +
        ' &middot; <span class="pill ' + (d.monthStatus === 'OPEN' ? 'gold' : 'dim') + '">' + esc(d.monthStatus || '-') + '</span>' +
        /* it is the branch that makes the round now, so say so here */
        ' &middot; ' + t('Every agent in your branch. The OM assigns the branch; the agents follow it.') +
        ((d.branches || []).length ? ' &middot; <span class="pill fire">' + esc((d.branches || []).join(', ')) + '</span>' : '') + '</p>' +
        raceBanner(false) +
        '<div class="grid cards" style="margin-bottom:16px">' +
        card('check', t('My agents'), fmt(all.length)) +
        card('flame', t('High earners'), fmt(all.length - byBand.F), t('LIST A-E')) +
        card('users', t('My branch base'), fmt(d.counts.total)) +
        '</div>' +
        '<div class="panel"><div class="row" style="align-items:center;margin-bottom:8px">' +
        '<h2 style="margin:0">' + svg('phone') + (showNew ? t('Agents no branch holds') : t('My agents')) + ' (' + list.length + ')</h2>' +
        '<div class="spacer"></div>' +
        (holdsBranch ? '' :
        '<button class="ghost mini' + (showNew ? '' : ' on') + '" data-action="baseScope" data-v="">' + t('My round') +
        ' <span class="pill dim">' + fmt((d.agents || []).length) + '</span></button>' +
        '<button class="ghost mini' + (showNew ? ' on' : '') + '" data-action="baseScope" data-v="1">' + t('NO BRANCH YET') +
        ' <span class="pill ' + (d.counts.unclaimed ? 'fire' : 'dim') + '">' + fmt(d.counts.unclaimed || 0) + '</span></button>') +
        '</div>' +
        /* SERVING ONE NO LONGER MAKES HIM YOURS. The round is the branch now, so
         * this list is the orphans - agents whose branch is not assigned to
         * anybody. The work still counts for whoever does it; the agent only
         * joins a round when the OM puts his branch under an officer. */
        (showNew ? '<p class="note" style="margin:0 0 8px">' +
          t('Agents in the company database whose branch is not assigned to any BDO. Serving one still counts for you, but he joins your round only when the OM gives his branch to you.') + ' ' +
          t('Agents whose physical location nobody has captured are here too - go, find the place and pin it.') + '</p>' : '') +
        '<div class="row filters fbox' + (state._fboxOpen ? ' open' : '') + '" style="margin-bottom:6px">' +
        '<div class="field fbox-keep" style="flex:1;min-width:160px"><label>' + t('Search') + '</label>' +
        '<input id="baseSearch" placeholder="' + esc(t('name, acc, phone, branch, location...')) + '" value="' + esc(state._baseSearch || '') + '" autocomplete="off"></div>' +
        fboxButton([fld, fk, fs, fl, fbr, fac, state._baseSort && state._baseSort !== 'band' ? 1 : ''].filter(Boolean).length) +
        '<div class="field"><label>' + t('Search in') + '</label><select data-change="baseField">' +
        [['', t('Everything')], ['name', t('Agent')], ['acc', 'Acc'], ['phone', t('Phone')],
         ['branch', t('Branch')], ['location', t('Location')]].map(function (o) {
          return '<option value="' + o[0] + '"' + (fld === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label>' + t('KPI still to do') + '</label><select data-change="baseKpi">' +
        [['', t('Any')], ['visit:no', t('Visit not done')], ['apk:no', t('APK not done')],
         ['active:no', t('Inactive')], ['active:none', t('No status')], ['visit:yes', t('Visit done')], ['apk:yes', t('APK done')],
         ['active:yes', t('Active')]].map(function (o) {
          return '<option value="' + o[0] + '"' + (fk === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label>' + t('Served') + '</label><select data-change="baseServed">' +
        [['', t('Any')], ['no', t('Not served yet')], ['yes', t('Already served')]].map(function (o) {
          return '<option value="' + o[0] + '"' + (fs === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label>' + t('Location') + '</label><select data-change="baseLoc">' +
        [['', t('Any')], ['missing', t('Missing')], ['has', t('Captured')]].map(function (o) {
          return '<option value="' + o[0] + '"' + (fl === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label>' + t('Branch') + '</label><select data-change="baseBranch">' +
        ['<option value="">' + t('All') + '</option>'].concat(branches.map(function (b) {
          return '<option value="' + esc(b) + '"' + (fbr === b ? ' selected' : '') + '>' + esc(b) + '</option>';
        })).join('') + '</select></div>' +
        '<div class="field"><label>' + t('Acceleration') + '</label><select data-change="baseAccel">' +
        [['', t('Any')], ['short', t('Still short')], ['done', t('Target achieved')], ['target', t('Has a target')]].map(function (o) {
          return '<option value="' + o[0] + '"' + (fac === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label>' + t('Sort by') + '</label><select data-change="baseSort">' +
        [['band', t('High-earner list')], ['name', t('Agent')], ['branch', t('Branch')], ['todo', t('Most still to do')],
         ['accel', t('Acceleration - least left first')]].map(function (o) {
          return '<option value="' + o[0] + '"' + (so === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
        }).join('') + '</select></div>' +
        (fk || fb || q || fs || fl || fbr || fld || fac ? '<button class="ghost mini" data-action="baseClear">' + t('Clear') + '</button>' : '') +
        '</div>' +
        (bandChips ? '<div class="row" style="margin-bottom:10px">' + bandChips + '</div>' : '') +
        '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>List</th><th>Agent</th><th>Phone</th><th>Location</th><th>Branch</th><th>KPIs (Served / Visit / APK / Active)</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
        /* GROWING the round, directly under the round itself: a brand-new agent
         * counts in Activeness exactly like waking a sleeping one, so the two
         * belong together and belong here. */
        '<div class="panel"><div class="row" style="align-items:center">' +
        '<h2 style="margin:0">' + svg('zap') + t('Grow my round') + '</h2><div class="spacer"></div>' +
        (editable ? '<button class="btn mini" data-action="recruit">+ ' + t('Recruit new agent') + '</button>' : '') + '</div>' +
        '<p class="note">' + t('A brand-new agent you bring in counts in your Activeness exactly like waking a sleeping one.') + '</p></div>' +
        /* The sleeping list used to hang here too. It has one home now - the
         * Activeness tab - because two homes meant an officer could work one
         * copy and be told off from the other. */
        '';
      var sb = elById('baseSearch');
      if (sb) {
        sb.addEventListener('input', function () {
          state._baseSearch = sb.value;
          clearTimeout(state._baseTimer);
          state._baseTimer = setTimeout(function () { renderTab(); }, 220);
        });
        if (state._baseSearch) { sb.focus(); sb.setSelectionRange(sb.value.length, sb.value.length); }
      }
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  /* ---- high-earner priority list (bands A-E, live not-served match) ---- */
  var BAND_META = { A: 'above 2,000,000', B: 'above 1,000,000', C: 'above 500,000', D: 'above 100,000', E: 'above 50,000' };
  /* An officer now reads his high earners inside his own base list, filtered by
   * band (LIST A-E), and the OM downloads them from the Team screen. The
   * station-picker panel those two paths replaced is gone, and nothing has
   * rendered #heStation or #heBox since - so heStationsFill() and heLoad() sat
   * here unreachable, looking maintained. */
  /* New agent recruited in the field - counts as the BDO's activeness credit. */
  function recruitModal() {
    openModal('<h2>' + svg('users') + ' ' + t('Recruit new agent') + '</h2>' +
      '<p class="note">' + t('Fill the new agent\'s details - he joins your base as NEW + ACTIVE and counts in your Activeness.') + '</p>' +
      '<div class="field"><label>Acc name</label><input id="rcName" placeholder="agent full name"></div>' +
      '<div class="field"><label>Acc number</label><input id="rcAcc" placeholder="e.g. 01J7731842000"></div>' +
      '<div class="field"><label>Branch</label>' + branchPicker('rcBranch') + '</div>' +
      '<div class="field"><label>Phone</label><input id="rcPhone" inputmode="tel" placeholder="e.g. 2557XXXXXXXX"></div>' +
      '<div class="field"><label>Physical location</label><input id="rcLoc" placeholder="e.g. Kaloleni, opposite NMB Bank"></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
      '<button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="btn" data-action="recruitSave">' + t('Save new agent') + '</button></div>');
    var f = elById('rcName'); if (f) f.focus();
  }
  function recruitSave() {
    api('agent_recruit', { body: {
      name: elById('rcName').value.trim(), acc: elById('rcAcc').value.trim(),
      branch: elById('rcBranch').value.trim(), phone: elById('rcPhone').value.trim(),
      location: elById('rcLoc').value.trim()
    } }).then(function () {
      closeModal();
      toast(t('Agent added - counted in your Activeness'), 'ok');
      renderTab();
    }).catch(function (e) { toast(e.message, 'err'); });
  }

  /* Recruitment pipeline: form -> audit -> approved -> paid+POS -> real agent. */
  var PIPE_STAGES = ['Form', 'Audit', 'Approved', 'Paid+POS', 'Agent'];
  function pipePanel(pipe) {
    var rows = (pipe && pipe.rows || []).map(function (r) {
      var stage = Number(r.stage);
      var chips = PIPE_STAGES.map(function (s, i) {
        return '<span class="kchip ' + (i < stage ? 'done' : 'off') + '">' + s + (i < stage ? ' &#10003;' : '') + '</span>';
      }).join(' ');
      var next = stage >= 5
        ? '<span class="pill ok">' + t('DONE') + ' ' + esc(r.acc) + '</span>'
        : '<button class="kchip todo" data-action="pipeNext" data-id="' + r.id + '" data-stage="' + stage + '" data-name="' + esc(r.name) + '">' +
          (stage === 1 ? t('Passed bank audit?') : stage === 2 ? t('Approved?') : stage === 3 ? t('Paid & POS assigned?') : t('Fill acc & location')) + '</button>';
      return '<tr><td class="c-name">' + esc(r.name) + '<div class="note">' + esc(r.branch) + ' &middot; ' + t('champion') + ': ' + esc(r.champion) + (r.phone ? ' &middot; ' + esc(r.phone) : '') + '</div></td>' +
        '<td class="c-kpis"><div class="kchips">' + chips + ' ' + next + '</div></td></tr>';
    }).join('') || '<tr><td colspan="2" class="note">' + t('No forms yet - tap "New agent form" to start one.') + '</td></tr>';
    return '<div class="panel"><div class="row" style="align-items:center;margin-bottom:8px"><h2 style="margin:0">' + svg('users') + t('Recruitment pipeline') + '</h2><div class="spacer"></div>' +
      '<button class="btn mini" data-action="pipeAdd">+ ' + t('New agent form') + '</button></div>' +
      '<div class="tablewrap cardwrap"><table class="cardable"><thead><tr><th>' + t('Recruit') + '</th><th>' + t('Stages') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  /* ---------------- Daily Report (separate BDO tab) ---------------- */
  /*
   * ===================== MY VISITS =====================
   *
   * What he has walked, and what is left.
   *
   * A visit used to exist only as a tick on an agent row inside My Agents. He
   * could see that THIS agent had been visited; he could not see what HE had
   * done - how many, which agents, on which day, or how far off his target he
   * stood. Worse, when an upload took a tick off him the agent row went back
   * to looking exactly as it had before he ever walked there, so the work did
   * not merely stop counting: it left no mark at all.
   *
   * This page is his record. The headline figure is the one his SCORE uses,
   * not a second count made here, so "how far to 100%" and the percentage he
   * is paid on are the same number.
   */
  function viewMyVisits(v) {
    v.innerHTML = '<h1 class="page-title">' + t('My Visits') + '</h1>' +
      '<p class="page-sub">' + t('Every agent you have visited, and the ones still to go. A visit you tick is yours: an office file can add to this, never take it off.') + '</p>' +
      '<div id="mvBox"><div class="note">' + t('Loading') + '...</div></div>';
    /* a fresh arrival sorts the list afresh - see mvKeepOrder */
    state._mvOrder = null;
    myVisitsLoad();
  }
  /*
   * THE LIST DOES NOT REARRANGE ITSELF UNDER HIS THUMB (v2.11.2).
   *
   * The server hands the agents back visited-first, newest at the top. That is
   * the right order for a record and the wrong one for a man working down a
   * list: he ticks the ninth row, it jumps to the first, and everything he has
   * not done yet shifts up a line - so the next row he reaches for is not the
   * row he was looking at.
   *
   * So the order of the FIRST load is kept for as long as he stays on the
   * page. Agents the server did not have then go on the end. Leaving the page,
   * or changing month, sorts it afresh.
   */
  function mvKeepOrder(d) {
    var rows = d.agents || [];
    var key = (d.bdo || '') + '|' + (d.month || '');
    if (state._mvOrder && state._mvOrderKey === key) {
      var ix = {}, n = state._mvOrder.length;
      state._mvOrder.forEach(function (id, i) { ix[id] = i; });
      var pos = {};
      rows.forEach(function (a, i) { pos[a.id] = ix[a.id] == null ? n + i : ix[a.id]; });
      rows.sort(function (a, b) { return pos[a.id] - pos[b.id]; });
    }
    state._mvOrderKey = key;
    state._mvOrder = rows.map(function (a) { return a.id; });
  }
  /* Where he is reading: the window, and the table's own scroller (.tablewrap
   * caps at 60vh, so on a desktop the list he is working down scrolls inside
   * the box, not with the page). Both have to come back or a tick throws him
   * back to the top of a list of forty. */
  function mvPlace() {
    var box = elById('mvBox');
    var w = box ? box.querySelector('.tablewrap') : null;
    var sb = elById('mvSearch');
    return { y: window.pageYOffset || 0, t: w ? w.scrollTop : 0, q: sb ? sb.value : '' };
  }
  function mvRestore(p) {
    if (!p) return;
    /* He narrowed the list to find the man; redrawing must not hand him back
     * all forty. The box is new markup, so put his words back and let the
     * filter run again on its own listener. */
    var sb = elById('mvSearch');
    if (sb && p.q) { sb.value = p.q; sb.dispatchEvent(new Event('input')); }
    var box = elById('mvBox');
    var w = box ? box.querySelector('.tablewrap') : null;
    if (w) w.scrollTop = p.t;
    window.scrollTo(0, p.y);
  }
  function myVisitsLoad(keepPlace) {
    var place = keepPlace ? mvPlace() : null;
    api('my_visits', { qs: state._mvMonth ? '&month=' + encodeURIComponent(state._mvMonth) : '' })
      .then(function (d) {
        mvKeepOrder(d);
        state._mv = d; state._mvMonth = d.month;
        var box = elById('mvBox'); if (!box) return;
        box.innerHTML = myVisitsHtml(d);
        myVisitsRewire();
        mvRestore(place);
      }, function (e) { var b = elById('mvBox'); if (b) b.innerHTML = errBox(e); });
  }
  function myVisitsRewire() {
    var box = elById('mvBox'), sb = elById('mvSearch');
    if (!box || !sb) return;
    sb.addEventListener('input', function () {
      var q = sb.value.trim().toLowerCase();
      var n = 0;
      box.querySelectorAll('tbody tr[data-s]').forEach(function (tr) {
        var hit = !q || tr.getAttribute('data-s').indexOf(q) >= 0;
        tr.style.display = hit ? '' : 'none';
        if (hit) n++;
      });
      var c = elById('mvCount'); if (c) c.textContent = fmt(n) + ' ' + t('shown');
    });
  }
  function dayText(at, withYear) {
    /* '2026-12-09 14:22:01' -> '9 Dec' - the day is what he remembers by. With
     * the year where the question is HOW OLD this is rather than which day. */
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(at || ''));
    if (!m) return '';
    var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return Number(m[3]) + ' ' + M[Number(m[2]) - 1] + (withYear ? ' ' + m[1] : '');
  }
  function mvWhen(at) { return dayText(at); }
  /*
   * TICKING A VISIT FROM THIS PAGE (v2.11.1).
   *
   * The same endpoint the agent list calls - one ledger and one way in, so a
   * visit is a visit wherever he recorded it. What is different is what
   * happens after: the page is read back from the server instead of the chip
   * being swapped where it stands.
   *
   * That costs one request and is worth it. The whole promise of this page is
   * the distance to 100%, and that figure is the SCORED one - worked out from
   * his branches, his flags and the month's weights, none of which can be
   * recomputed honestly in the browser. A chip that went green while the
   * headline stayed on 4 / 6 would tell him the tick had not counted, which is
   * the exact fear this page was built to answer.
   */
  function mvMark(id, name) {
    api('kpi_mark', { body: { agentId: Number(id), kpi: 'visit' } })
      .then(function () {
        toast(t('Visit recorded') + ' - ' + esc(name), 'ok');
        myVisitsLoad(true);
      })
      .catch(function (e) {
        toast(e.message, 'err');
        /* The server ANSWERED - already ticked by a colleague, the month just
         * closed, visits switched off mid-month - so what is on screen is out
         * of date and the truth is one read away. A dead connection answers
         * nothing, and redrawing then would throw away a list he can still
         * work from. */
        if (e.data) myVisitsLoad(true);
      });
  }
  /*
   * AND TAKING ONE BACK. The wrong row gets tapped; a man who cannot correct
   * it either carries a visit he never made or goes to his OM about a
   * thirty-second mistake. The same endpoint the agent list's cross uses, so
   * the rules are the server's: his own live tick, inside the six-hour
   * window, not flagged. The cross is only drawn where the server has already
   * said yes (canUndo), so it never offers what it cannot do.
   */
  function mvUnmark(id, name) {
    api('kpi_unmark', { body: { agentId: Number(id), kpi: 'visit' } })
      .then(function () {
        toast(t('Visit removed') + ' - ' + esc(name), 'ok');
        myVisitsLoad(true);
      })
      .catch(function (e) {
        toast(e.message, 'err');
        if (e.data) myVisitsLoad(true);
      });
  }
  function myVisitsHtml(d) {
    var rows = d.agents || [];
    var done = Number(d.done) || 0;
    var f = state._mvFilter || 'all';
    var list = rows.filter(function (a) {
      if (f === 'done') return a.visited;
      if (f === 'todo') return !a.visited;
      return true;
    });
    var nDone = rows.filter(function (a) { return a.visited; }).length;
    var nTodo = rows.length - nDone;

    var months = (d.months || []).map(function (m) {
      return '<option value="' + esc(m) + '"' + (m === d.month ? ' selected' : '') + '>' + esc(monthWords(m)) + '</option>';
    }).join('');

    /*
     * HOW FAR TO 100%. With a target set, the tile is the attainment his score
     * is built on. With none set, there is no 100% to be far from, and a bar
     * invented out of his branch size would be a different promise from the
     * one he is measured against - so it says what it knows and nothing more.
     */
    var head = d.target > 0
      ? kpiTile('check', t('Visits this month'), fmt(done) + ' / ' + fmt(d.target), done, d.target,
                (d.left > 0
                  ? '<b>' + fmt(d.left) + '</b> ' + t('more to reach 100%')
                  : '<b>' + t('Target reached') + '</b>'))
      : kpiTile('check', t('Visits this month'), fmt(done), null, null,
                t('No visit target set for you this month') +
                (d.roundSize ? ' \u00b7 ' + fmt(d.roundSize) + ' ' + t('agents in your branches') : ''));

    var notes = [];
    if (!d.scored) notes.push(t('Visits are not being scored this month.'));
    if (d.monthStatus === 'CLOSED') notes.push(t('This month is closed - nothing here can change now.'));
    if (d.lifetime) notes.push(fmt(d.lifetime) + ' ' + t('visits since you started'));
    /*
     * WHY THE TILE AND THE LIST CAN DISAGREE. He is scored on his branches, so
     * a visit to an agent outside them is real work that does not count here.
     * Unexplained, the gap between "5 visited" and "4 / 6" reads as the app
     * losing one of his visits - the very complaint this page exists to end.
     */
    var off = rows.filter(function (a) { return a.visited && !a.inRound; }).length;
    if (off) notes.push(fmt(off) + ' ' + t('of these are outside your branches, so they do not count towards your target'));
    /* Two doors to one record is only reassuring if the page says so - an
     * officer who thinks this tick is a different tick will go and do it
     * twice. And a cross that is there in the morning and gone by evening
     * needs its rule said once, where he can read it, rather than discovered. */
    if (d.canMark) {
      notes.push(t('Tick a visit here as you make it - it counts the same as the agent list, and you can undo your own tick for 6 hours'));
    }

    var body = list.map(function (a) {
      var key = ((a.name || '') + ' ' + (a.acc || '') + ' ' + (a.phone || '') + ' ' +
                 (a.branch || '') + ' ' + (a.location || '') + ' ' + (a.by || '')).toLowerCase();
      /* WHERE IT CAME FROM, not who it is credited to. A visit the FILE gave
       * him is the file's, even though it scores for him: telling him "You"
       * for a tick he never made is how he ends up defending work he cannot
       * remember doing. */
      var who = !a.visited ? ''
        : (a.src === 'bdo'
            ? (a.mine ? '<b>' + t('You') + '</b>' : esc(a.by))
            : '<span class="note">' + t('the office file') + (a.file ? ' \u00b7 ' + esc(a.file) : '') + '</span>');
      /*
       * WHAT HE IS WALKING INTO (v2.11.2). Whether the agent is still
       * transacting, and whether anybody has served him this month, decide
       * what the visit is FOR - and both were a tab away, on a screen he had
       * to leave this list to reach.
       *
       * A BLANK IS NOT DORMANT (v1.95): the file simply never carried a cell
       * for him, and calling that INACTIVE sent officers to wake a man nobody
       * said was asleep. Red is kept for the agent who really has stopped;
       * 'not served' is work outstanding, not an alarm, so it stays quiet -
       * on a page whose one action is the tick, a wall of red would bury it.
       */
      var act = a.act === 'ACTIVE' ? '<span class="pill ok">' + t('Active') + '</span>'
              : a.act === 'INACTIVE' ? '<span class="pill bad">' + t('Inactive') + '</span>'
              : '<span class="pill dim">' + t('No status') + '</span>';
      var srv = a.served ? '<span class="pill ok">' + t('Served') + '</span>'
                         : '<span class="pill dim">' + t('Not served') + '</span>';
      var undo = a.canUndo
        ? '<button class="kchip-x" data-action="mvUnmark" data-id="' + a.id +
          '" data-name="' + esc(a.name || a.acc) + '" title="' + esc(t('Undo this tick')) +
          '" aria-label="' + esc(t('Undo this tick')) + '">&times;</button>'
        : '';
      /* RING BEFORE YOU WALK. One tap calls him, instead of a trip to another
       * screen with a pen. 'no phone' is said out loud, because a blank space
       * reads as the app not showing the number rather than as nobody ever
       * having written it down - and the second is something he can fix. */
      var tel = a.phone
        ? '<a class="pill fire" style="white-space:nowrap" href="tel:' + esc(a.phone) + '" title="' + esc(t('Call')) + ' ' +
          esc(a.name || a.acc) + '">' + svg('phone') + ' ' + esc(a.phone) + '</a>'
        : '<span class="pill dim">' + t('no phone') + '</span>';
      return '<tr data-s="' + esc(key) + '">' +
        '<td><b>' + esc(a.name || a.acc) + '</b><div class="note">' + esc(a.acc) + '</div>' +
          '<div class="kchips" style="margin-top:4px">' +
            (a.inRound ? '' : '<span class="pill">' + t('not in your branches') + '</span>') +
            tel + act + srv + '</div></td>' +
        '<td>' + esc(a.branch || '-') + '</td>' +
        '<td>' + (a.visited
          ? '<span class="pill ok" style="white-space:nowrap">' + svg('check') + ' ' +
            esc(mvWhen(a.at) || t('done')) + undo + '</span>'
          /* HE IS STANDING AT THE SHOP. The page that tells him twelve are
           * left is the page the thirteenth should come off, so the row he is
           * already looking at carries the tick. Where he may not mark - an OM
           * reading his record, a month he is only looking back at - it stays
           * the plain words it was. */
          : (d.canMark
              ? '<button class="kchip todo" data-action="mvMark" data-id="' + a.id +
                '" data-name="' + esc(a.name || a.acc) + '">' + t('Tick visit') + '</button>'
              : '<span class="note">' + t('not yet') + '</span>')) + '</td>' +
        '<td>' + who + '</td></tr>';
    }).join('');

    var cleared = (d.cleared || []).map(function (c) {
      return '<tr><td><b>' + esc(c.name || c.acc) + '</b><div class="note">' + esc(c.acc) + '</div></td>' +
        '<td>' + esc(c.branch || '-') + '</td>' +
        '<td>' + esc(mvWhen(c.at) || '-') + '</td>' +
        '<td>' + esc(mvWhen(c.clearedAt)) + (c.file ? ' <span class="note">' + esc(c.file) + '</span>' : '') + '</td></tr>';
    }).join('');

    return '<div class="panel">' +
      '<div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">' +
        '<div class="field"><label>' + t('Month') + '</label><select id="mvMonth" data-change="mvMonth">' + months + '</select></div>' +
        '<div class="field" style="flex:1;min-width:180px"><label>' + t('Search') + '</label>' +
          '<input id="mvSearch" placeholder="' + t('name, account, phone, branch') + '"></div>' +
      '</div>' +
      '<div class="tiles">' + head + '</div>' +
      (notes.length ? '<p class="note">' + notes.join(' \u00b7 ') + '</p>' : '') +
      '</div>' +
      '<div class="panel">' +
      '<div class="row subtabs" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">' +
        '<button class="role-chip' + (f === 'all' ? ' active' : '') + '" data-action="mvFilter" data-v="all">' +
          t('All') + ' <span class="pill">' + fmt(rows.length) + '</span></button>' +
        '<button class="role-chip' + (f === 'done' ? ' active' : '') + '" data-action="mvFilter" data-v="done">' +
          t('Visited') + ' <span class="pill good">' + fmt(nDone) + '</span></button>' +
        '<button class="role-chip' + (f === 'todo' ? ' active' : '') + '" data-action="mvFilter" data-v="todo">' +
          t('Still to visit') + ' <span class="pill">' + fmt(nTodo) + '</span></button>' +
        '<span class="note" id="mvCount" style="margin-left:auto">' + fmt(list.length) + ' ' + t('shown') + '</span>' +
      '</div>' +
      (list.length
        ? '<div class="tablewrap"><table><thead><tr><th>' + t('Agent') + '</th><th>' + t('Branch') + '</th>' +
          '<th>' + t('Visited') + '</th><th>' + t('By') + '</th></tr></thead><tbody>' + body + '</tbody></table></div>'
        : emptyState('users', t('Nothing here'),
            f === 'done' ? t('No visits recorded for this month yet.')
            : f === 'todo' ? t('Every agent in your branches has been visited.')
            : t('No agents in your branches yet. Ask your OM to assign you a branch.'))) +
      '</div>' +
      (cleared ? '<div class="panel"><h2>' + svg('alert') + t('Taken off by an office file') + '</h2>' +
        '<p class="note">' + t('These visits were removed when a performance file did not name them. From now on a visit you tick yourself is never removed - this is the record of what was.') + '</p>' +
        '<div class="tablewrap"><table><thead><tr><th>' + t('Agent') + '</th><th>' + t('Branch') + '</th>' +
        '<th>' + t('Ticked') + '</th><th>' + t('Taken off') + '</th></tr></thead><tbody>' + cleared + '</tbody></table></div></div>' : '');
  }

  function viewDaily(v) {
    /* base gives his weighted performance so each saved report moves the trend */
    Promise.all([api('daily_reports_get'), api('base'), isSpecial() ? api('recruit_pipe_list') : Promise.resolve(null),
                 isSpecial() ? api('specialist_summary') : Promise.resolve(null),
                 api('route_plans_get'), api('places_get')]).then(function (rr) {
      var d = rr[0], base = rr[1], pipe = rr[2], sum = rr[3], rp = rr[4], places = rr[5];
      if (base && base.branches) state._myBranches = base.branches;

      /* His saved places: tick as many as he plans to visit today and they are
       * joined into the route - no retyping the same spots every morning. */
      var placeList = (places && places.rows) || [];
      function placeChips(current) {
        var chosen = String(current || '').split(/\s*(?:->|,)\s*/).filter(Boolean);
        return placeList.map(function (p) {
          var on = chosen.indexOf(p.place) >= 0;
          return '<label class="role-chip' + (on ? ' active' : '') + '" style="cursor:pointer">' +
            '<input type="checkbox" class="rpPlace" value="' + esc(p.place) + '"' + (on ? ' checked' : '') + ' style="accent-color:var(--fire2);margin-right:5px">' +
            esc(p.place) + '</label>';
        }).join('');
      }
      function routeEditor(current, label) {
        return '<div class="row" style="margin-top:8px">' + (placeList.length ? placeChips(current) : '') + '</div>' +
          (placeList.length ? '<p class="note">' + t('Tick the places you will visit - they fill the route below.') + '</p>' : '') +
          '<div class="row" style="margin-top:6px"><input id="rpPlan" maxlength="2000" style="flex:1;min-width:200px" value="' + esc(current || '') + '" placeholder="' + esc(t('e.g. Kaloleni -> Sakina -> Njiro, then HYDOM branch')) + '">' +
          '<button class="btn" data-action="routeSave">' + label + '</button></div>' +
          '<div class="row" style="margin-top:6px"><div class="field" style="flex:1;min-width:160px"><label>' + t('Save a place for next time') + '</label>' +
          '<input id="newPlace" maxlength="160" placeholder="' + esc(t('e.g. Kaloleni')) + '"></div>' +
          '<button class="ghost mini" data-action="placeAdd">+ ' + t('Save place') + '</button></div>';
      }

      /* today's ROUTE PLAN (EAT): write before 10:00; leader approves/assigns */
      var todayPlan = (rp.rows || []).filter(function (r) { return r.date === rp.today; })[0];
      var before10 = Number((rp.now || '00:00').slice(0, 2)) < 10;
      var routeHtml;
      if (todayPlan && todayPlan.status !== 'PENDING') {
        var rpPill = todayPlan.status === 'APPROVED' ? '<span class="pill ok">APPROVED</span>'
          : todayPlan.status === 'ASSIGNED' ? '<span class="pill fire">ASSIGNED ' + (todayPlan.by_leader ? '&middot; ' + esc(todayPlan.by_leader) : '') + '</span>'
          : '<span class="pill bad">REJECTED' + (todayPlan.note ? ' &middot; ' + esc(todayPlan.note) : '') + '</span>';
        routeHtml = '<div class="note" style="margin-top:6px">' + rpPill + ' ' + esc(todayPlan.plan) + '</div>' +
          (todayPlan.status === 'REJECTED' && before10
            ? routeEditor(todayPlan.plan, t('Resend plan'))
            : '');
      } else if (todayPlan) {
        routeHtml = '<div class="note" style="margin-top:6px"><span class="pill gold">PENDING</span> ' + esc(todayPlan.plan) + ' &middot; ' + t('waiting for your team leader') + '</div>' +
          (before10 ? routeEditor(todayPlan.plan, t('Update plan')) : '');
      } else if (before10) {
        routeHtml = routeEditor('', t('Send route plan'));
      } else {
        routeHtml = '<div class="note" style="margin-top:6px"><span class="pill bad">' + t('CLOSED') + '</span> ' + t('Route plans close at 10:00 EAT - ask your team leader to assign one.') + '</div>';
      }
      /* ACTIVENESS work lives here now (moved out of My Agent Base): recruiting
       * a new agent counts in the SAME activeness KPI as waking a sleeping one. */
      var canMark = can('mybase', 'e') && base.monthStatus === 'OPEN';
      /* wake + recruit now live entirely on the FIELD ACTIVITY tab */
      var activenessPanel = '';
      var routePanel = can('mybase', 'e')
        ? '<div class="panel"><h2>' + svg('pin') + t('My route plan today') + ' <span class="pill dim">' + esc(rp.now || '') + ' EAT</span></h2>' +
          '<p class="note">' + t('Write the places you are going to visit BEFORE 10:00 EAT. Your team leader approves it.') + '</p>' + routeHtml + '</div>'
        : '';
      /*
       * HIS SCORE LIVES ON HIS DASHBOARD - drawn from these very numbers by the
       * same perfBars(). A second copy of those bars here was one screen showing
       * another screen's panel. What belongs on the page where he writes the
       * report is only the answer to 'did that move anything': the number, and
       * the way to the bars.
       */
      var scoreLine = base.performance
        ? '<div class="sec"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap">' +
          '<b>' + t('My weighted score this month') + '</b> ' + flagPill(base.performance.flag, base.performance.score) +
          '<div class="spacer"></div>' +
          '<button class="ghost mini" data-action="tab" data-tab="dashboard">' + t('See where it comes from') + '</button>' +
          '</div></div>'
        : '<div class="sec"><div class="note">' + esc(t('Your OM has not set your targets for')) + ' ' + esc(base.month || '') + ' ' + esc(t('yet - your weighted score will appear here.')) + '</div></div>';
      /* the activeness specialist types NOTHING: his report is COMPUTED from
       * his agent taps + forms, so it always matches the agent list. No float
       * shortage for him either. */
      if (sum) {
        v.innerHTML =
          '<h1 class="page-title">' + t('Daily Report') + '</h1>' +
          '<p class="page-sub">' + esc(sum.month) + ' &middot; ' + t('computed from your agent list and forms - nothing to type, nothing to forget') + '</p>' +
          '<div class="grid cards" style="margin-bottom:16px">' +
          card('users', t('Inactive visited'), fmt(sum.inactiveVisited), t('waked + won\'t-return')) +
          card('zap', t('Waked up'), fmt(sum.waked)) +
          card('alert', t('Won\'t return'), fmt(sum.wontReturn)) +
          card('check', t('Forms submitted'), fmt(sum.formsSubmitted), t('became agents') + ': ' + fmt(sum.recruited)) +
          '</div>' +
          routePanel + activenessPanel + (pipe ? pipePanel(pipe) : '') +
          reportDaysPanel(d, base.month || curMonth(), true);
        return;
      }
      v.innerHTML =
        '<h1 class="page-title">' + t('Daily Report') + '</h1>' +
        '<p class="page-sub">' + t('Type only FLOAT here. Every other KPI is ticked on the agent itself, so we always know which agent was handled by whom.') + '</p>' +
        /* the day in the order he lives it: the route before 10:00, the float
         * when he comes back, the month underneath both */
        routePanel +
        '<div class="panel"><h2>' + svg('cal') + t('Send report') + '</h2>' +
        '<div class="row"><div class="field"><label>' + t('Report date (today or up to 2 days back)') + '</label><input id="drDate" type="date" value="' + isoToday() + '" min="' + isoDaysAgo(2) + '" max="' + isoToday() + '"></div>' +
        '<div class="field"><label>' + t('Total float served') + '</label><input id="drFloat" type="number" min="0" placeholder="0"></div></div>' +
        '<p class="note" style="margin-top:8px">' + svg('users') + ' ' + t('Serving, visits, APK and activeness: tick them on the agent, not here.') + ' <button class="ghost tiny" data-action="tab" data-tab="' + (can('agents', 'v') ? 'agents' : 'mybase') + '">' + t('Open agent list') + '</button></p>' +
        '<div class="row" style="margin-top:10px"><button class="btn" data-action="drSave">' + t('Save report') + '</button>' +
        '<button class="ghost" data-action="shortage">' + svg('alert') + ' ' + t('Report float shortage') + '</button></div>' +
        scoreLine + '</div>' +
        activenessPanel + (pipe ? pipePanel(pipe) : '') +
        /* OK / LATE / MISS for every working day, with the float he typed in the
         * cell. The 14-row table that used to sit here showed those same floats
         * and the same LATE marks, one screen-length above them. */
        reportDaysPanel(d, base.month || curMonth(), true);
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  function drSave() {
    api('daily_report_save', { body: { date: elById('drDate').value, float: elById('drFloat').value } })
      .then(function (d) { toast('Daily report saved for ' + d.date, 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function shortageModal() {
    openModal('<h2>' + svg('alert') + ' Float shortage</h2>' +
      '<p class="note">Seen by management only.</p>' +
      '<div class="field"><label>Amount short</label><input id="shAmt" type="number" min="1" placeholder="0"></div>' +
      '<div class="field"><label>Reason</label><input id="shReason" placeholder="what happened"></div>' +
      '<div class="field"><label>When will you recover it? (within 24hrs)</label><input id="shRecover" placeholder="e.g. today 18:00"></div>' +
      '<label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="shNotified"> I have already notified the manager</label>' +
      '<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="ghost" data-action="closeModal">Cancel</button>' +
      '<button class="danger" data-action="shortageSave">Submit</button></div>');
  }
  function shortageSave() {
    api('shortage_save', { body: { amount: elById('shAmt').value, reason: elById('shReason').value, recoverBy: elById('shRecover').value, notified: elById('shNotified').checked } })
      .then(function () { closeModal(); toast('Shortage reported to management', 'ok'); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /*
   * THE LOCATION CELL (v1.99): the place, who entered or last edited it and
   * when, and - for any officer who can work agents - an Edit button. Any
   * officer may correct any agent's location; the name stays on it.
   */
  function locCellHtml(a) {
    var loc = (a.physical_location || '').trim();
    var who = a.locByName || a.locBy || '';
    var when = (a.locAt || '').slice(0, 10);
    var edit = (can('mybase', 'e') && a.id)
      ? ' <button class="ghost mini loc-edit" data-action="setLoc" data-id="' + a.id + '" data-name="' + esc(a.name || '') +
        '" data-loc="' + esc(loc) + '" title="' + esc(t('Edit location')) + '">' + svg('pin') + ' ' + (loc ? t('Edit') : t('Add')) + '</button>'
      : '';
    return (loc ? esc(loc) : '<span class="pill bad">missing</span>') + edit +
      (loc && who ? '<div class="note loc-by">' + t('by') + ' ' + esc(who) + (when ? ' &middot; ' + esc(when) : '') + '</div>' : '');
  }
  function setLocModal(id, name, cur) {
    openModal('<h2>' + svg('pin') + ' ' + t('Location of') + ' ' + esc(name) + '</h2>' +
      '<div class="field"><label>' + t('Physical location') + '</label><input id="locInput" value="' + esc(cur || '') +
      '" placeholder="e.g. Sakina, near the mosque"></div>' +
      '<p class="note">' + t('Your name is saved with the location, and the old one is kept in the history below.') + '</p>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="btn" data-action="setLocGo" data-id="' + id + '">' + t('Save location') + '</button></div>' +
      '<div id="locHist" style="margin-top:14px"><div class="note">' + t('Loading') + '...</div></div>');
    api('agent_location_history', { qs: '&agentId=' + encodeURIComponent(id) }).then(function (d) {
      var box = elById('locHist'); if (!box) return;
      var items = d.items || [];
      box.innerHTML = items.length
        ? '<h3 style="margin:0 0 6px;font-size:14px">' + t('Location history') + '</h3>' +
          '<div class="tablewrap"><table><thead><tr><th>' + t('When') + '</th><th>' + t('By') + '</th><th>' + t('Location') + '</th></tr></thead><tbody>' +
          items.map(function (h) {
            return '<tr><td>' + esc(String(h.at || '').slice(0, 16)) + '</td><td>' + esc(h.by_name || h.by_user) + '</td><td>' +
              esc(h.new_loc) + (h.old_loc ? '<div class="note">' + t('was') + ': ' + esc(h.old_loc) + '</div>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<p class="note">' + t('No edits recorded yet.') + '</p>';
    }).catch(function () { var box = elById('locHist'); if (box) box.innerHTML = ''; });
  }
  /* Fast path: swap the tapped chip in place. NEVER reloads the page or loses
   * the user's position - the row stays where it is with a fresh green chip. */
  function chipDoneHtml(kpiKey, owner, agentId) {
    var c = KPI_CHIPS.filter(function (x) { return x.key === kpiKey; })[0];
    var lbl = kpiKey === 'active' ? 'Active' : (kpiKey === 'visit' ? 'Visit YES'
            : (kpiKey === 'apk' ? 'APK YES' : (c ? c.label : kpiKey)));
    /* Only MY own fresh mark (or a manager) gets the reverse ×. When the server
     * said "already done by <colleague>" the chip belongs to HIM - show it
     * locked, never as "done by you" with a working × . */
    var mine = state.user && owner === state.user.username;
    var reversible = mine || isManager();
    var x = reversible ? ' <button class="kchip-x" title="Reverse this mark" aria-label="Reverse this mark" data-action="kpiUnmark" data-id="' + agentId + '" data-kpi="' + kpiKey + '">&times;</button>' : '';
    return '<span class="kchip done' + (mine ? ' mine' : '') + '" title="Done by ' + esc(owner) + '">' +
      esc(lbl) + ' &#10003; <small>' + esc(owner) + '</small>' + x + '</span>';
  }
  function swapChip(node, kpi, owner) {
    if (!node || !node.parentNode) return false;
    var id = node.getAttribute('data-id');
    var tmp = document.createElement('span');
    tmp.innerHTML = chipDoneHtml(kpi, owner, id);
    node.parentNode.replaceChild(tmp.firstChild, node);
    return true;
  }
  /* label a freshly-reversed chip should fall back to, per KPI */
  var TODO_LABEL = { served: 'Not Served', visit: 'Visit NO', apk: 'APK NO', active: 'Inactive - wake up' };
  function kpiUnmark(id, kpi, node) {
    api('kpi_unmark', { body: { agentId: Number(id), kpi: kpi } })
      .then(function () {
        toast(t('Status updated'), 'ok');
        /* swap the reversed chip back to its "todo" state in place - no reload,
         * so the scroll position is kept */
        var chip = node && node.closest ? node.closest('.kchip') : null;
        if (chip && chip.parentNode) {
          var row = chip.closest ? chip.closest('tr') : null;
          var nameCell = row ? row.querySelector('.c-name') : null;
          var nm = nameCell ? (nameCell.childNodes[0] ? nameCell.childNodes[0].textContent.trim() : '') : '';
          var b = document.createElement('button');
          b.className = 'kchip todo';
          b.setAttribute('data-action', 'kpiMark');
          b.setAttribute('data-id', id);
          b.setAttribute('data-kpi', kpi);
          b.setAttribute('data-name', nm);
          b.textContent = TODO_LABEL[kpi] || kpi;
          chip.parentNode.replaceChild(b, chip);
        } else { renderTab(); }
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /* `confirmed` is set once the BDO has been through the serve dialog, so the
   * server knows he was offered the receipt-photo box. */
  function kpiMark(id, kpi, name, node, location, proof, proofNote, confirmed) {
    api('kpi_mark', { body: { agentId: Number(id), kpi: kpi, location: location || '', proof: proof || '', proofNote: proofNote || '', confirmed: confirmed ? '1' : '' } })
      .then(function () {
        toast(t('Status updated') + ' - ' + esc(name), 'ok');
        /* swap ONLY the tapped chip in place - never reload the list, so the
         * BDO keeps his scroll position and carries on down the page.
         * Where there is no chip to swap - the Activeness screen marks from a
         * button, not a chip - fall back to a redraw, or the row would sit
         * there still saying 'wake him' after he just did. */
        if (!swapChip(node, kpi, state.user.username)) renderTab();
      })
      .catch(function (e) {
        /* Not a dead end: tell him what to do about it. */
        if (e.data && e.data.omOnly) {
          openModal('<h2>' + svg('alert') + ' ' + t('Only the OM can give you this one') + '</h2>' +
            '<p>' + t('The performance file credits the PARTNER with serving this agent, so the credit is not yours to take.') + '</p>' +
            '<p class="note">' + t('If the visit was really yours, tell your OM - he can award the agent to you, and it counts in your month exactly the same.') + '</p>' +
            '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
            '<button class="btn" data-action="closeModal">' + t('I understand') + '</button></div>');
          return;
        }
        if (e.data && e.data.needLocation) { locationModal(id, kpi, name, node, e.data.receiptRule || 'optional', e.data.agentLoc || '', e.data.partnerServed); return; }
        if (e.data && e.data.needProof) { proofModal(id, name, node, e.data.agentLoc || ''); return; }
        toast(e.message, 'err');
        /* someone else already did it - show their name on the chip, in place */
        var m = String(e.message).match(/Already done by (\S+)/);
        if (m) swapChip(node, kpi, m[1]);
      });
  }
  /* ---------------- OM: award a partner-served agent to an officer ----------
   * Two calls, because that is honestly what happens: the partner's mark is
   * reversed, then the officer's is written in its place. Doing it behind one
   * button keeps the OM from having to know that.
   */
  function partnerAwardModal(id, name, loc) {
    api('members_list').then(function (rows) {
      var bdos = (rows || []).filter(function (r) { return r.role === 'bdo'; });
      if (!bdos.length) { toast(t('There are no BDO accounts to award him to'), 'err'); return; }
      openModal('<h2>' + svg('users') + ' ' + t('Award') + ' ' + esc(name) + '</h2>' +
        '<div class="panel" style="border-color:var(--bad);margin-bottom:10px;padding:12px">' +
        '<b>' + svg('alert') + ' ' + t('The file credits the PARTNER with serving this agent') + '</b>' +
        '<p class="note" style="margin:6px 0 0">' +
        t('Awarding him takes the serving credit off the partner and gives it to the officer you choose. It counts towards his month, and the audit trail records that you did it.') +
        '</p></div>' +
        '<div class="field"><label>' + t('Give the serving credit to') + '</label><select id="awardTo">' +
        bdos.map(function (b) {
          return '<option value="' + esc(b.username) + '">' + esc(b.name || b.username) + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field" style="margin-top:8px"><label>' + t('Physical location') + '</label>' +
        '<input id="awardLoc" value="' + esc(loc || '') + '" placeholder="e.g. Kaloleni, opposite NMB Bank"></div>' +
        '<p class="note">' + t('He cannot be marked served without a known location - it is how the follow-up team finds him.') + '</p>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
        '<button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
        '<button class="btn" data-action="awardGo" data-id="' + id + '">' + t('Award') + '</button></div>');
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  function partnerAwardGo(id) {
    var sel = elById('awardTo'); if (!sel) return;
    var to = sel.value;
    var loc = (elById('awardLoc') || {}).value || '';
    /* Check BEFORE the reversal. The award is two calls, and the first one
     * destroys the partner mark: if the second then fails for a missing
     * location the agent is left served by nobody at all, which is worse than
     * where we started. */
    if (!loc.replace(/^\s+|\s+$/g, '')) {
      toast(t('Type his physical location first - the award cannot finish without it'), 'err');
      return;
    }
    api('kpi_unmark', { body: { agentId: Number(id), kpi: 'served' } })
      .then(function () {
        return api('kpi_mark', { body: {
          agentId: Number(id), kpi: 'served', awardTo: to,
          location: loc, proof: '', proofNote: '', confirmed: '1'
        } });
      })
      .then(function () {
        closeModal();
        toast(t('Awarded to') + ' ' + to, 'ok');
        if (state.tab === 'agents') agentsBodyLoad(); else renderTab();
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /* Forced physical-location entry before an agent can be marked served. */
  /* Serving modal: physical location (required for the base count) + serving
   * RECEIPT photo (optional or compulsory per the OM's setting). Separate from
   * the wake-up receipt. */
  function locationModal(id, kpi, name, node, receiptRule, knownLoc, partnerServed) {
    var required = receiptRule === 'required';
    openModal('<h2>' + svg('pin') + ' ' + t('Serve') + ' ' + esc(name) + '</h2>' +
      /* Claiming an agent the file gave to the partner: say so plainly BEFORE he
       * fills anything in, so he knows the receipt is the whole case and that
       * the OM will be told. */
      (partnerServed
        ? '<div class="panel" style="border-color:var(--bad);margin-bottom:10px;padding:12px">' +
          '<b>' + svg('alert') + ' ' + t('The file says the PARTNER served this agent') + '</b>' +
          '<p class="note" style="margin:6px 0 0">' +
          t('You can still claim him if the visit was yours, but the receipt photo is compulsory and your OM is told so he can decide.') + '</p></div>'
        : '') +
      '<p class="note">' + t('Confirm the agent\'s physical location - it becomes his known location and counts him into your base.') + ' ' +
      t('Attach the receipt photo of what he transacted as your proof of serving.') + ' ' +
      t('Take the receipt photo now, or attach one already saved on your phone.') + '</p>' +
      '<div class="field"><label>' + t('Physical location') + '</label><input id="locInput" value="' + esc(knownLoc || '') + '" placeholder="e.g. Kaloleni, opposite NMB Bank"></div>' +
      '<div class="field" style="margin-top:8px"><label>' + t('Serving receipt photo') + ' ' +
      (required ? '<span class="pill bad">' + t('COMPULSORY') + '</span>' : '<span class="pill dim">' + t('optional') + '</span>') + '</label>' +
      photoPicker('serveFile') + '</div>' +
      '<div id="servePrev" style="margin-top:8px;text-align:center"></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
      '<button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="btn" data-action="locConfirm" data-id="' + id + '" data-kpi="' + kpi + '" data-name="' + esc(name) + '" data-req="' + (required ? '1' : '') + '">' + t('Save & mark served') + '</button></div>');
    state._locNode = node;
    state._serveProof = '';
    photoPickerWire('serveFile', 'servePrev', function (dataUrl) {
      state._serveProof = dataUrl;
    });
  }
  /* ---------------- where the photo comes from ----------------
   * `capture="environment"` does not mean "prefer the camera" on a phone - it
   * means CAMERA ONLY, and the gallery is not offered at all. So a receipt he
   * photographed at the agent's counter an hour ago, or one a colleague sent
   * him on WhatsApp, could never be attached. Two separate inputs: one goes
   * straight to the camera, one straight to the gallery, both feeding the same
   * preview. The camera sits first because a fresh photo is the honest default.
   */
  function photoPicker(base) {
    /* input BEFORE its own label so the focus ring can follow it in CSS */
    return '<div class="row pick-row">' +
      '<input class="pick-input" id="' + base + 'Cam" type="file" accept="image/*" capture="environment">' +
      '<label class="pick-btn" for="' + base + 'Cam">' + svg('camera') + ' ' + t('Take photo') + '</label>' +
      '<input class="pick-input" id="' + base + 'Gal" type="file" accept="image/*">' +
      '<label class="pick-btn" for="' + base + 'Gal">' + svg('gallery') + ' ' + t('Choose from gallery') + '</label>' +
      '</div>';
  }
  /* Both inputs share one handler, and picking from one clears the other so the
   * last photo chosen is always the one that gets sent. */
  function photoPickerWire(base, prevId, done) {
    ['Cam', 'Gal'].forEach(function (which) {
      var inp = elById(base + which);
      if (!inp) return;
      inp.addEventListener('change', function () {
        var other = elById(base + (which === 'Cam' ? 'Gal' : 'Cam'));
        if (other) other.value = '';
        readPhoto(inp.files && inp.files[0], elById(prevId), done);
      });
    });
  }
  /* ---------------- photo picker (shared, resilient) ----------------
   * Phones hand us formats a plain <img> cannot decode (iPhone HEIC above all).
   * The old code just fired onerror and left the Save button dead, which is the
   * "it gets stuck" the field reported. Now: try createImageBitmap (widest
   * format support), fall back to Image, and if BOTH fail send the original
   * file untouched as long as the server will accept it. The user always gets
   * either a preview or a real explanation - never a frozen button. */
  function readPhoto(file, box, done) {
    if (!file) return;
    var MAXB = 4 * 1024 * 1024;
    function show(msg, cls) { if (box) box.innerHTML = '<span class="' + (cls || 'note') + '">' + esc(msg) + '</span>'; }
    function preview(dataUrl) {
      if (box) box.innerHTML = '<img src="' + dataUrl + '" alt="receipt preview" style="max-width:100%;max-height:140px;border-radius:10px">';
      done(dataUrl);
    }
    show(t('Preparing the photo...'));
    function shrink(src, w0, h0, cleanup) {
      try {
        var max = 1280, w = w0, h = h0;
        if (w > max || h > max) { var s = max / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(src, 0, 0, w, h);
        var out = cv.toDataURL('image/jpeg', 0.72);
        if (cleanup) cleanup();
        preview(out);
        return true;
      } catch (e) { if (cleanup) cleanup(); return false; }
    }
    function rawFallback() {
      /* no decode possible - ship the original bytes if the server takes them */
      if (!/^image\/(jpeg|png|webp)$/i.test(file.type || '')) {
        show(t('This photo format is not supported. Take the picture with the camera instead.'), 'err');
        return;
      }
      if (file.size > MAXB) { show(t('Photo too large - take a smaller picture.'), 'err'); return; }
      var fr = new FileReader();
      fr.onload = function () { preview(String(fr.result)); };
      fr.onerror = function () { show(t('Could not read the photo - try again.'), 'err'); };
      fr.readAsDataURL(file);
    }
    function viaImage() {
      var url = URL.createObjectURL(file);
      var img = new Image();
      var settled = false;
      var guard = setTimeout(function () {
        if (settled) return; settled = true;
        URL.revokeObjectURL(url); rawFallback();
      }, 12000); /* never hang forever */
      img.onload = function () {
        if (settled) return; settled = true; clearTimeout(guard);
        if (!shrink(img, img.width, img.height, function () { URL.revokeObjectURL(url); })) rawFallback();
      };
      img.onerror = function () {
        if (settled) return; settled = true; clearTimeout(guard);
        URL.revokeObjectURL(url); rawFallback();
      };
      img.src = url;
    }
    if (window.createImageBitmap) {
      createImageBitmap(file).then(function (bmp) {
        if (!shrink(bmp, bmp.width, bmp.height, function () { if (bmp.close) bmp.close(); })) viaImage();
      }).catch(viaImage);
    } else viaImage();
  }
  /* Waking an INACTIVE agent needs a receipt photo. The photo is downscaled on
   * the phone (max 1280px JPEG) so it uploads fast even on slow networks. */
  function proofModal(id, name, node, knownLoc) {
    openModal('<h2>' + svg('zap') + ' ' + t('Wake') + ' ' + esc(name) + '</h2>' +
      '<p class="note">' + t('Take a photo of the agent\'s TRANSACTION RECEIPTS as proof he is transacting again. Management can open it from his chip.') + ' ' +
      t('Take the receipt photo now, or attach one already saved on your phone.') + '</p>' +
      '<div class="field"><label>' + t('Receipt photo') + '</label>' +
      photoPicker('proofFile') + '</div>' +
      '<div id="proofPrev" style="margin-top:8px;text-align:center"></div>' +
      '<div class="field" style="margin-top:8px"><label>' + t('No photo? Confirm by words - how are you SURE he transacted?') + '</label>' +
      '<input id="proofNote" maxlength="255" placeholder="' + esc(t('e.g. I saw his float statement at the branch today')) + '"></div>' +
      '<div class="field" style="margin-top:8px"><label>' + t('Confirm his physical location (for the follow-up)') + '</label>' +
      '<input id="proofLoc" maxlength="255" value="' + esc(knownLoc || '') + '" placeholder="' + esc(t('e.g. Kaloleni, opposite NMB Bank')) + '"></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px">' +
      '<button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="btn" data-action="proofConfirm" data-id="' + id + '" data-name="' + esc(name) + '" disabled>' + t('Save proof & wake') + '</button></div>');
    state._locNode = node;
    state._proofData = '';
    function proofReady() {
      var btn = document.querySelector('[data-action=proofConfirm]');
      var locOk = elById('proofLoc') && elById('proofLoc').value.trim() !== '';
      var proofOk = state._proofData || (elById('proofNote') && elById('proofNote').value.trim().length >= 10);
      if (btn) btn.disabled = !(proofOk && locOk);
    }
    state._proofReady = proofReady;
    var noteInp = elById('proofNote');
    noteInp.addEventListener('input', proofReady);
    elById('proofLoc').addEventListener('input', proofReady);
    photoPickerWire('proofFile', 'proofPrev', function (dataUrl) {
      state._proofData = dataUrl;
      if (state._proofReady) state._proofReady();
    });
  }

  /* ---------------- weekly upload ---------------- */
  /* ---------------- DATABASE UPLOAD ----------------
   * Every file the office feeds the system comes through one door, and the KIND
   * of file decides what it is allowed to do. Only the PERFORMANCE file scores
   * anybody or raises a flag; the rest maintain the database and nothing more.
   * One screen, one file box, one type - rather than five separate panels each
   * with its own half-remembered rules. */
  var UPLOAD_KINDS = [
    { k: 'performance', label: 'Weekly performance', icon: 'chart', scores: true,
      hint: 'The result file. Writes the office KPI totals, gives each BDO his credits, and raises flags where a BDO claim is not backed. This is the ONLY file that judges anybody.',
      cols: 'Agent Account, Agent Name, Phone, Branch, Servicing, Agent Visit, APK, Agent Activeness, SA Commission, Served Status, SA Station. Optional: BDO, Physical Location.' },
    { k: 'fixed', label: 'Monthly database (fixed)', icon: 'users', scores: false,
      hint: 'The start-of-month baseline: every agent with his standing status - nobody served, no visits, no float, activeness as it stands, APK version where known. Refreshes the agent database only. NO credits, NO office totals and NO flags, so it is safe to upload late even after the BDOs have been out serving all week.',
      cols: 'Agent Account, Agent Name, Phone, Branch, SA Station, Agent Activeness, APK. Optional: Physical Location.' },
    { k: 'location', label: 'Physical locations', icon: 'pin', scores: false,
      hint: 'Fills in where agents actually are. Touches the address only - no KPI, no score, no flag.',
      cols: 'Agent Account, Physical Location. Optional: Agent Name, Branch, SA Station.' },
    { k: 'commission', label: 'Commission file', icon: 'dollar', scores: false,
      hint: 'The month\'s commission per agent, used to work out the release percentage. Kept per SA station.',
      cols: 'Agent Account, Agent Name, SA Commission, Served Status, SA Station.' },
    { k: 'highearners', label: 'High-earner list', icon: 'flame', scores: false,
      hint: 'Ranks agents by TOTAL COMMISSION - what the agent himself earned, not the dealer\'s share of it - into LIST A above 2M, B above 1M, C above 500K, D above 100K, E above 50K, so every BDO chases the valuable ones first. Anything at or under 50K is not on the list. Uploading REPLACES the previous list; upload the new file whenever the bank sends one.',
      cols: 'Agent Account, Agent Name, Total Commission, SA Station. The monthly Hardware file carries all four - upload it as it comes.' }
  ];
  /*
   * ===================== THE PREPARED AGENT REPORT =====================
   *
   * The workbook the office used to assemble by hand: the header block with
   * the totals and how they sit against the whole network, the breakdown by
   * branch (or by officer on the overall copy), the priority line, then every
   * agent with his serving, visiting and activeness.
   *
   * ORDERED BY COMMISSION, HIGHEST FIRST, WITH NO COMMISSION COLUMN. The order
   * is the instruction - an officer works down a list - but what each agent
   * earns the company is not his to know, and printing it would turn a work
   * list into a ranking of who is worth calling. The No. column carries the
   * priority instead.
   *
   * Stacked cells in the sample became two rows here: the free SheetJS build
   * writes number formats but not wrap-text, and a stacked cell without wrap
   * shows only its first line - which would silently drop half the summary.
   */
  function agentReportDownload(bdo) {
    var m = state._repMonth || state.openMonth || curMonth();
    toast(t('Building the report...'), 'ok');
    api('agent_report', { qs: '&month=' + encodeURIComponent(m) + (bdo ? '&bdo=' + encodeURIComponent(bdo) : '') })
      .then(function (d) {
        if (!(d.rows || []).length) { toast(t('No agents in that scope.'), 'warn'); return; }
        var pc = function (f) { return Math.round((f || 0) * 1000) / 10 + '%'; };
        var N = '#,##0', P = '0.0%';
        var scopeLine = d.scope === 'overall'
          ? (d.branchCount + ' ' + t('branches'))
          : String(d.sub || '').replace(/^Branch:\s*/, '').split(', ').join(' + ');
        var netLine = d.scope === 'overall'
          ? (d.bdoCount + ' BDOs  \u00b7  ' + d.vacantCount + ' ' + t('unallocated branches'))
          : ('Network: ' + fmt(d.network.agents) + ' ' + t('agents'));
        /* the summary block above the table, as the office knows it */
        var pre = [
          { cells: ['AGENTS', '', 'SERVED', 'VISITED', '', 'ACTIVE'], bold: true, fill: XLC.sect },
          { cells: [d.totals.agents, '', d.totals.served, d.totals.visited, '', d.totals.active],
            bold: true, fmts: [N, '', N, N, '', N] },
          { cells: [scopeLine, '', d.totals.servedFrac, d.totals.visitedFrac, '', d.totals.activeFrac],
            fmts: ['', '', P, P, '', P] },
          { cells: [netLine, '', d.totals.notServed + ' not served', d.totals.notVisited + ' not visited', '',
                    d.totals.inactive + ' inactive'] }
        ];
        if (d.scope !== 'overall') {
          pre.push({ cells: ['', '', 'Network: ' + pc(d.network.servedFrac), 'Network: ' + pc(d.network.visitedFrac), '',
                             'Network: ' + pc(d.network.activeFrac)] });
        }
        pre.push({ cells: [] });
        pre.push({ cells: [d.groupLabel], bold: true, fill: XLC.sect });
        (d.groups || []).forEach(function (g) {
          pre.push({ cells: [g.name + (g.sub ? '  -  ' + g.sub : ''), '',
                             g.served + ' served  \u00b7  ' + pc(g.servedFrac),
                             g.visited + ' visited  \u00b7  ' + pc(g.visitedFrac), '',
                             g.active + ' active  \u00b7  ' + pc(g.activeFrac)], bold: true });
          pre.push({ cells: [g.agents + ' agents', '', g.notServed + ' not served', g.notVisited + ' not visited', '',
                             g.inactive + ' inactive'] });
        });
        pre.push({ cells: [] });
        pre.push({ cells: ['PRIORITY:  ' + d.priority + ' ' +
                           t('inactive agents have not been visited. Filter Activeness = INACTIVE and Visiting = NO.')],
                   bold: true });
        var stamp = String(d.generated || '').replace(/\s+/g, '');
        xlSave((d.scope === 'overall' ? 'OVERALL_OM_Agents_' : (d.bdo + '_Agents_')) + stamp, [{
          name: String(d.title).slice(0, 28) || 'Report',
          title: String(d.title || '') + '  \u2013  AGENT PERFORMANCE',
          sub: String(d.sub || '') + '   |   Data as at ' + d.generated +
               '   |   Hardware Supermarkets, CRDB Super Agent',
          cols: [{ h: 'No.', w: 6, align: 'c' }, { h: 'Agent Acc', w: 18, align: 'c' },
                 { h: 'Agent Name', w: 34 }, { h: 'Phone', w: 15, align: 'c' },
                 { h: 'Branch', w: 18, align: 'c' }, { h: 'Serving', w: 13, align: 'c' },
                 { h: 'Visiting', w: 10, align: 'c' }, { h: 'Activeness', w: 12, align: 'c' }],
          rows: d.rows.map(function (r, i) {
            return [i + 1, r.acc, r.name, r.phone, r.branch, r.serving, r.visiting, r.activeness];
          }),
          band: true, freeze: 3, pre: pre,
          notes: ['Activeness = ' + d.monthName +
                  ' status. INACTIVE includes agents with no transaction recorded this year.'],
          /* the three words the officer is looking for */
          cellStyle: function (i, v) {
            if (i < 5) return null;
            if (v === 'NO' || v === 'INACTIVE' || v === 'NOT SERVED') return { bold: true, color: XLC.red };
            if (v === 'YES' || v === 'ACTIVE') return { bold: true, color: XLC.green };
            return null;
          }
        }]);
        toast(fmt(d.rows.length) + ' ' + t('agents in the report'), 'ok');
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function scPct(n, d) { return d ? Math.round(n / d * 100) : 0; }
  /* green / amber / red, as fill + ink - a document, so fixed colours, not the theme */
  function scBand(p) {
    if (p >= 80) return ['#dcf5d3', '#1d6b1f'];
    if (p >= 50) return ['#fff1c7', '#8a5a00'];
    return ['#ffdcd6', '#a3271b'];
  }
  /*
   * ---------------- THE DRAWING KIT ----------------
   *
   * Three reports are drawn on a canvas: the BDO performance card, the same
   * card as a comparison against the previous file, and the till report. They
   * share one font stack, one shrink-to-fit text routine and one letterhead,
   * so a picture from this app always looks like a picture from this app.
   *
   * Document colours are fixed and never the theme's: these leave the app as
   * a file and are read on somebody else's phone, in somebody else's group.
   */
  var PIC_FONT = '"Segoe UI", Roboto, Arial, sans-serif';
  function picKit(W, H) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    function font(px, w) { g.font = (w || 700) + ' ' + px + 'px ' + PIC_FONT; }
    /* shrink until it fits - a long name must never run into the next column -
     * but never below minPx: past that it is cut short with an ellipsis, so a
     * long name stays readable from across the room */
    function text(s, x, y, maxW, px, colour, align, w, minPx) {
      s = String(s); var size = px, floor = minPx || 14;
      font(size, w);
      while (size > floor && g.measureText(s).width > maxW) { size -= 2; font(size, w); }
      if (g.measureText(s).width > maxW) {
        while (s.length > 1 && g.measureText(s + '\u2026').width > maxW) s = s.slice(0, -1);
        s = s.replace(/\s+$/, '') + '\u2026';
      }
      g.fillStyle = colour; g.textAlign = align || 'left'; g.textBaseline = 'middle';
      g.fillText(s, x, y);
    }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    return { cv: cv, g: g, font: font, text: text };
  }
  /* the letterhead every picture carries */
  function picHead(k, W, M, HEAD, title, right1, right2) {
    k.g.fillStyle = '#14213d'; k.g.fillRect(0, 0, W, HEAD);
    k.g.fillStyle = '#f57c00'; k.g.fillRect(0, HEAD - 12, W, 12);
    k.text('HARDWARE SUPERMARKETS \u2013 CRDB SUPER AGENT', M, 70, W - 2 * M - 760, 34, '#c9d3e6', 'left', 700);
    k.text(title, M, 150, W - 2 * M - 760, 76, '#ffffff', 'left', 800);
    k.text(String(right1 || '').toUpperCase(), W - M, 110, 700, 60, '#ffffff', 'right', 800);
    k.text(right2 || '', W - M, 170, 700, 32, '#c9d3e6', 'right', 600);
  }
  /* lay a column set out from M and give back the width the picture needs */
  /* 2026-11-26 -> 26 Nov 2026: a date in the small print of a picture */
  function picDay(v) {
    if (!v) return '';
    var x = new Date(v + 'T00:00:00');
    return isNaN(x) ? v : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function picCols(cols, M) {
    var x = M;
    cols.forEach(function (c) { c.x = x; x += c.w; });
    return x + M;
  }

  /*
   * ===================== THE BRANCH SCORECARD =====================
   *
   * One picture for the wall and one workbook behind it. The picture is drawn
   * straight onto a canvas with big bold type and colour on every number that
   * matters, so it can be read across a room or on a phone in a WhatsApp
   * group. The workbook carries the same summary, then one sheet per BDO with
   * every agent in his branches and his status on every KPI.
   *
   * WHICH COLUMNS, AND WEIGHED HOW (v2.5). The office does not send the same
   * picture every month: a month about waking agents up does not need the
   * float column, and a month about float does not need three activeness
   * columns. So the items are chosen before the picture is drawn, and each
   * scored KPI carries a weight you can type - the SCORE column is then
   * recomputed exactly the way the server computes it (pct x weight, over the
   * weights that count), FOR THIS PICTURE ONLY. Nobody's real score, and no
   * month's official weights, are touched by anything on this screen.
   */
  var SC_ITEMS = [
    { k: 'agents', label: ['AGENTS'], w: 170, kpi: '', good: 'up' },
    { k: 'served', label: ['SERVED'], w: 230, kpi: 'serving', good: 'up' },
    { k: 'float', label: ['FLOAT SERVED', '(TZS)'], w: 320, kpi: 'float', good: 'up' },
    { k: 'visit', label: ['VISITS'], w: 220, kpi: 'visits', good: 'up' },
    { k: 'apk', label: ['APK', 'UPDATED'], w: 190, kpi: 'apk', good: 'up' },
    { k: 'accel', label: ['TXN', 'ACCELERATION'], w: 230, kpi: 'accel', good: 'up' },
    /* The activeness weight sits on NET ACTIVE, because the net is what the
     * score is made of. The two columns either side of it are its halves -
     * neither is scored on its own, and saying "not scored" of INACTIVE TO
     * ACTIVE would read as though waking agents had stopped counting. */
    { k: 'woken', label: ['INACTIVE', 'TO ACTIVE'], w: 170, kpi: '', half: true, good: 'up' },
    { k: 'lost', label: ['ACTIVE TO', 'INACTIVE'], w: 170, kpi: '', half: true, good: 'down' },
    { k: 'net', label: ['NET', 'ACTIVE'], w: 160, kpi: 'activeness', good: 'up' },
    { k: 'score', label: ['SCORE'], w: 210, kpi: '', good: 'up' }
  ];
  /* what the report has always shown - APK is the one you opt into */
  var SC_DEFAULT = ['agents', 'served', 'float', 'visit', 'accel', 'woken', 'lost', 'net', 'score'];
  function scChosen(opts) {
    var want = (opts && opts.cols && opts.cols.length) ? opts.cols : SC_DEFAULT;
    var out = SC_ITEMS.filter(function (it) { return want.indexOf(it.k) >= 0; });
    return out.length ? out : SC_ITEMS.filter(function (it) { return SC_DEFAULT.indexOf(it.k) >= 0; });
  }
  /*
   * THE SAME ARITHMETIC AS bdo_score() IN lib/helpers.php: each KPI's pct
   * (already capped at 100 by the server) times its weight, over the weights
   * that actually count - a KPI with no weight or no target is not scored, so
   * it cannot drag the average down for work nobody asked for. Typing the
   * month's own weights back in therefore reproduces the real score exactly;
   * the picture only re-scores when a weight was actually changed.
   */
  function scReScore(o, weights) {
    var kp = o.scoreKpis;
    if (!kp) return null;
    var acc = 0, wsum = 0;
    Object.keys(kp).forEach(function (key) {
      var w = Number((weights || {})[key]) || 0, q = kp[key] || {};
      if (w > 0 && Number(q.target) > 0 && q.pct !== null && q.pct !== undefined) {
        acc += Number(q.pct) * w; wsum += w;
      }
    });
    return wsum > 0 ? Math.round(acc / wsum) : null;
  }
  function scorecardPng(d, opts) {
    opts = opts || {};
    var items = scChosen(opts);
    var M = 60, HEAD = 250, TH = 120, RH = 140, FOOT = 120;
    var offs = d.officers || [];
    /* branches nobody holds are one line of their own, under the office total */
    var vac = d.vacant && d.vacant.agents ? d.vacant : null;
    var H = HEAD + TH + RH * (offs.length + 1 + (vac ? 1 : 0)) + FOOT;
    var cols = [{ k: 'bdo', label: ['BDO / BRANCH'], w: 400 }].concat(items.map(function (it) {
      return { k: it.k, label: it.label, w: it.w };
    }));
    var W = picCols(cols, M);
    var k = picKit(W, H), g = k.g, text = k.text, font = k.font;
    var byKey = {}; cols.forEach(function (c) { byKey[c.k] = c; });
    /* the score each row carries: the office's own, or the one your weights make */
    var scoreOf = function (o) { return opts.reweighted ? scReScore(o, opts.weights) : o.score; };
    var shown = offs.map(scoreOf);
    var sSum = 0, sN = 0;
    shown.forEach(function (s) { if (s !== null && s !== undefined) { sSum += s; sN++; } });
    var totalScore = opts.reweighted ? (sN ? Math.round(sSum / sN) : null) : d.totals.score;

    picHead(k, W, M, HEAD, 'BDO PERFORMANCE REPORT', d.monthName, 'As at ' + d.generated);

    /* column headings */
    var y = HEAD;
    g.fillStyle = '#e8ecf4'; g.fillRect(0, y, W, TH);
    cols.forEach(function (c) {
      var cx = c.k === 'bdo' ? c.x + 16 : c.x + c.w / 2;
      var al = c.k === 'bdo' ? 'left' : 'center';
      c.label.forEach(function (line, ix) {
        var off = c.label.length > 1 ? (ix ? 20 : -20) : 0;
        text(line, cx, y + TH / 2 + off, c.w - 16, 30, '#14213d', al, 800);
      });
    });
    y += TH;

    /* the float column is set in ONE size, the largest that fits its widest
     * figure, so a billion does not shrink beside a million */
    var floatPx = 58;
    if (byKey['float']) {
      var fc = byKey['float'], vals = offs.concat([d.totals]).concat(vac ? [vac] : []);
      font(floatPx, 800);
      while (floatPx > 30 && vals.some(function (o) {
        return o.float != null && g.measureText(fmt(o.float)).width > fc.w - 20;
      })) { floatPx -= 2; font(floatPx, 800); }
    }
    /* one cell: a big number, an optional small line under it, an optional tint */
    function cell(c, yy, big, small, fill, ink) {
      if (!c) return;
      if (fill) { g.fillStyle = fill; g.fillRect(c.x + 6, yy + 8, c.w - 12, RH - 16); }
      text(big, c.x + c.w / 2, yy + RH / 2 - (small ? 16 : 0), c.w - 20, c.k === 'float' ? floatPx : 58, ink || '#111111', 'center', 800);
      if (small) text(small, c.x + c.w / 2, yy + RH / 2 + 38, c.w - 20, 28, ink || '#555555', 'center', 600);
    }
    function rowOf(o, yy, isTotal, isVacant, score) {
      var sp = scPct(o.served, o.agents), vp = scPct(o.visited, o.agents), ap = scPct(o.accelDone, o.accelTarget);
      var net = o.woken - o.lost;
      var c0 = cols[0];
      if (isTotal) {
        text('TOTAL', c0.x + 16, yy + RH / 2 - 18, c0.w - 24, 50, '#ffffff', 'left', 800);
        text(offs.length + ' BDOs', c0.x + 16, yy + RH / 2 + 32, c0.w - 24, 28, '#c9d3e6', 'left', 600);
      } else if (isVacant) {
        text('UNALLOCATED BRANCHES', c0.x + 16, yy + RH / 2 - 18, c0.w - 24, 40, '#444444', 'left', 800, 26);
        text((o.branches || []).join(', ') || '-', c0.x + 16, yy + RH / 2 + 32, c0.w - 24, 28, '#666666', 'left', 600, 22);
      } else {
        text(String(o.name).toUpperCase(), c0.x + 16, yy + RH / 2 - 18, c0.w - 24, 48, '#14213d', 'left', 800, 38);
        text((o.branches || []).join(', ') || '-', c0.x + 16, yy + RH / 2 + 32, c0.w - 24, 30, '#555555', 'left', 600, 24);
      }
      var ink = isTotal ? '#ffffff' : null;
      cell(byKey['agents'], yy, fmt(o.agents), '', null, ink);
      var sb = scBand(sp);
      cell(byKey['served'], yy, fmt(o.served), sp + '%  (' + fmt(o.agents - o.served) + ' left)', isTotal ? null : sb[0], isTotal ? ink : sb[1]);
      /* the full figure, not 1.25B - it must read exactly as the workbook does */
      cell(byKey['float'], yy, o.float === null || o.float === undefined ? '-' : fmt(o.float), '', null, ink);
      var vb = scBand(vp);
      cell(byKey['visit'], yy, fmt(o.visited), vp + '%  (' + fmt(o.agents - o.visited) + ' left)', isTotal ? null : vb[0], isTotal ? ink : vb[1]);
      var kb = scBand(scPct(o.apk, o.agents));
      cell(byKey['apk'], yy, fmt(o.apk), scPct(o.apk, o.agents) + '%', isTotal ? null : kb[0], isTotal ? ink : kb[1]);
      var ab = scBand(ap);
      cell(byKey['accel'], yy, o.accelTarget ? fmt(o.accelDone) + ' / ' + fmt(o.accelTarget) : '-',
           o.accelTarget ? ap + '%' : '', isTotal || !o.accelTarget ? null : ab[0],
           isTotal ? ink : (o.accelTarget ? ab[1] : '#777777'));
      cell(byKey['woken'], yy, (o.woken ? '+' : '') + fmt(o.woken), '', null, isTotal ? '#9be27a' : (o.woken ? '#1d6b1f' : '#444444'));
      cell(byKey['lost'], yy, (o.lost ? '-' : '') + fmt(o.lost), '', null, isTotal ? '#ff9d92' : (o.lost ? '#a3271b' : '#444444'));
      var nb = net > 0 ? ['#dcf5d3', '#1d6b1f'] : net < 0 ? ['#ffdcd6', '#a3271b'] : ['#eeeeee', '#444444'];
      cell(byKey['net'], yy, (net > 0 ? '+' : net < 0 ? '-' : '') + fmt(Math.abs(net)), '', isTotal ? null : nb[0],
           isTotal ? (net >= 0 ? '#9be27a' : '#ff9d92') : nb[1]);
      if (isVacant) { cell(byKey['score'], yy, '-', '', null, '#777777'); return; }
      var has = score !== null && score !== undefined;
      var scb = scBand(has ? score : 0);
      cell(byKey['score'], yy, has ? score + '%' : '-', isTotal && has ? 'average' : '',
           isTotal || !has ? null : scb[0], isTotal ? ink : (has ? scb[1] : '#777777'));
    }
    var brk = [];   /* row boundaries a PDF page may end on - see canvasPdf */
    offs.forEach(function (o, ix) {
      g.fillStyle = ix % 2 ? '#f6f8fb' : '#ffffff'; g.fillRect(0, y, W, RH);
      rowOf(o, y, false, false, shown[ix]);
      g.fillStyle = '#d5dbe6'; g.fillRect(M, y + RH - 2, W - 2 * M, 2);
      y += RH;
      brk.push(y);
    });
    g.fillStyle = '#14213d'; g.fillRect(0, y, W, RH);
    rowOf(d.totals, y, true, false, totalScore);
    y += RH;
    brk.push(y);
    if (vac) {
      g.fillStyle = '#eceff3'; g.fillRect(0, y, W, RH);
      rowOf(vac, y, false, true, null);
      y += RH;
      brk.push(y);
    }
    var tableEnd = y;

    /* key, the way it is printed under any office table - lifted a line, to
     * make room for the one thing about the SCORE column that cannot be read
     * off the table itself */
    var ky = y + FOOT / 2 - 20, kx = M;
    text('Key:', kx, ky, 120, 30, '#333333', 'left', 700);
    kx += 90;
    [['#dcf5d3', '80% and above'], ['#fff1c7', '50% - 79%'], ['#ffdcd6', 'Below 50%']].forEach(function (key) {
      g.fillStyle = key[0]; g.fillRect(kx, ky - 18, 44, 36);
      g.strokeStyle = '#b8c0cc'; g.lineWidth = 2; g.strokeRect(kx, ky - 18, 44, 36);
      text(key[1], kx + 60, ky, 320, 30, '#333333', 'left', 600);
      kx += 60 + 300;
    });
    /* which file the float column was read from - and, if the score column was
     * re-weighed on this screen, that it is NOT the official score */
    var note = d.floatCrdb
      ? 'Float: CRDB daily file of ' + d.floatCrdb + (d.floatFrom && d.actFromFile ? ' \u00b7 activeness: performance file of ' + d.floatFrom.at : '')
      : d.floatFrom
      ? (d.actFromFile ? 'Float and activeness' : 'Float') + ': performance file of ' + d.floatFrom.at
      : 'Float: no performance file yet';
    if (opts.reweighted) note = 'Scored by the weights chosen for this report, not the month\'s official weights. ' + note;
    text(note, W - M, ky, W - 2 * M - 1100, 30, '#555555', 'right', 600);
    /* SAID IN FULL, not squeezed into the corner note: the SCORE column reads
     * the NET ACTIVE column, not INACTIVE TO ACTIVE, and the man whose round
     * went backwards is scored for going backwards. */
    text('SCORE: activeness is scored on NET ACTIVE - woken less those that fell asleep - so a round that lost more than it woke scores below nothing.',
         M, ky + 44, W - 2 * M, 28, '#555555', 'left', 600);
    k.cv._wide = true;
    k.cv._head = HEAD; k.cv._head2 = TH; k.cv._head2To = tableEnd; k.cv._breaks = brk;
    return k.cv;
  }

  /*
   * ================= THE SAME CARD, AS A MOVEMENT =================
   *
   * What changed since the file before this one. Both sides are photographs
   * taken at a CRDB upload (crdb_snap, schema v41), never one photograph and
   * one live count: a comparison of "then" against "a few minutes of work
   * later" would show movement nobody made.
   *
   * Each cell carries the new figure big and the movement under it, tinted
   * green when the number went the right way and red when it did not - and
   * "no change" stays grey, because a flat day is information too.
   *
   * The score here is the one each file was signed off with, so the weights
   * chosen on the report screen do NOT apply: a photograph keeps no record of
   * how each KPI stood, only of the score it produced.
   */
  function scoreComparePng(d, opts) {
    opts = opts || {};
    var snaps = d.snaps || [];
    if (snaps.length < 2) return null;
    var now = snaps[0], was = snaps[1];
    var items = scChosen(opts);
    var M = 60, HEAD = 250, TH = 120, RH = 140, FOOT = 120;
    var prev = {};
    (was.officers || []).forEach(function (o) { prev[o.bdo] = o; });
    var offs = (now.officers || []).slice().sort(function (a, b) {
      var sa = a.score === null ? -1 : a.score, sb = b.score === null ? -1 : b.score;
      if (sa !== sb) return sb - sa;
      return String(a.name).localeCompare(String(b.name));
    });
    var H = HEAD + TH + RH * (offs.length + 1) + FOOT;
    var cols = [{ k: 'bdo', label: ['BDO / BRANCH'], w: 400 }].concat(items.map(function (it) {
      return { k: it.k, label: it.label, w: Math.max(it.w, 230) };
    }));
    var W = picCols(cols, M);
    var k = picKit(W, H), g = k.g, text = k.text, font = k.font;
    var byKey = {}; cols.forEach(function (c) { byKey[c.k] = c; });
    var goodOf = {}; SC_ITEMS.forEach(function (it) { goodOf[it.k] = it.good; });

    picHead(k, W, M, HEAD, 'WHAT MOVED SINCE THE LAST FILE',
            now.dayText, 'Compared with the file of ' + was.dayText);

    var y = HEAD;
    g.fillStyle = '#e8ecf4'; g.fillRect(0, y, W, TH);
    cols.forEach(function (c) {
      var cx = c.k === 'bdo' ? c.x + 16 : c.x + c.w / 2;
      var al = c.k === 'bdo' ? 'left' : 'center';
      c.label.forEach(function (line, ix) {
        var off = c.label.length > 1 ? (ix ? 20 : -20) : 0;
        text(line, cx, y + TH / 2 + off, c.w - 16, 30, '#14213d', al, 800);
      });
    });
    y += TH;

    /* the value a column reads off a row, and how it is printed */
    function valOf(o, key) {
      if (!o) return null;
      if (key === 'net') return (o.woken || 0) - (o.lost || 0);
      if (key === 'visit') return o.visited;
      if (key === 'accel') return o.accelDone;
      if (key === 'score') return o.score === null || o.score === undefined ? null : o.score;
      return o[key];
    }
    function showVal(key, v) {
      if (v === null || v === undefined) return '-';
      if (key === 'score') return v + '%';
      return fmt(v);
    }
    function moveCell(c, yy, key, o, p, isTotal) {
      if (!c) return;
      var v = valOf(o, key), w = valOf(p, key);
      var dv = (v === null || w === null) ? null : v - w;
      var good = goodOf[key] || 'up';
      var dir = dv === null || dv === 0 ? 0 : (good === 'down' ? (dv < 0 ? 1 : -1) : (dv > 0 ? 1 : -1));
      var tint = isTotal ? null : (dir > 0 ? '#dcf5d3' : dir < 0 ? '#ffdcd6' : '#f1f3f6');
      var ink = isTotal ? (dir > 0 ? '#9be27a' : dir < 0 ? '#ff9d92' : '#ffffff')
                        : (dir > 0 ? '#1d6b1f' : dir < 0 ? '#a3271b' : '#444444');
      if (tint) { g.fillStyle = tint; g.fillRect(c.x + 6, yy + 8, c.w - 12, RH - 16); }
      text(showVal(key, v), c.x + c.w / 2, yy + RH / 2 - 16, c.w - 20, 54, isTotal ? '#ffffff' : '#111111', 'center', 800);
      var small = dv === null ? (w === null ? 'new' : 'no figure')
                : dv === 0 ? 'no change'
                : (dv > 0 ? '+' : '\u2212') + showVal(key, Math.abs(dv));
      text(small, c.x + c.w / 2, yy + RH / 2 + 40, c.w - 20, 30, ink, 'center', 800);
    }
    function rowOf(o, yy, isTotal) {
      var p = isTotal ? was.totals : prev[o.bdo];
      var c0 = cols[0];
      if (isTotal) {
        text('TOTAL', c0.x + 16, yy + RH / 2 - 18, c0.w - 24, 50, '#ffffff', 'left', 800);
        text(offs.length + ' BDOs', c0.x + 16, yy + RH / 2 + 32, c0.w - 24, 28, '#c9d3e6', 'left', 600);
      } else {
        text(String(o.name).toUpperCase(), c0.x + 16, yy + RH / 2 - 18, c0.w - 24, 48, '#14213d', 'left', 800, 38);
        text((o.branches || []).join(', ') || '-', c0.x + 16, yy + RH / 2 + 32, c0.w - 24, 30, '#555555', 'left', 600, 24);
      }
      items.forEach(function (it) { moveCell(byKey[it.k], yy, it.k, o, p, isTotal); });
    }
    var brk = [];   /* row boundaries a PDF page may end on - see canvasPdf */
    offs.forEach(function (o, ix) {
      g.fillStyle = ix % 2 ? '#f6f8fb' : '#ffffff'; g.fillRect(0, y, W, RH);
      rowOf(o, y, false);
      g.fillStyle = '#d5dbe6'; g.fillRect(M, y + RH - 2, W - 2 * M, 2);
      y += RH;
      brk.push(y);
    });
    if (now.totals) {
      g.fillStyle = '#14213d'; g.fillRect(0, y, W, RH);
      rowOf(now.totals, y, true);
      y += RH;
      brk.push(y);
    }
    var tableEnd = y;
    var ky = y + FOOT / 2, kx = M;
    text('Key:', kx, ky, 120, 30, '#333333', 'left', 700);
    kx += 90;
    [['#dcf5d3', 'moved the right way'], ['#ffdcd6', 'moved the wrong way'], ['#f1f3f6', 'no change']].forEach(function (key) {
      g.fillStyle = key[0]; g.fillRect(kx, ky - 18, 44, 36);
      g.strokeStyle = '#b8c0cc'; g.lineWidth = 2; g.strokeRect(kx, ky - 18, 44, 36);
      text(key[1], kx + 60, ky, 400, 30, '#333333', 'left', 600);
      kx += 60 + 380;
    });
    text('Both sides are the figures as they stood when that day\'s CRDB file was uploaded. The score is the one each file was signed off with.',
         W - M, ky, W - 2 * M - 1500, 30, '#555555', 'right', 600);
    k.cv._wide = true;
    k.cv._head = HEAD; k.cv._head2 = TH; k.cv._head2To = tableEnd; k.cv._breaks = brk;
    return k.cv;
  }

  /*
   * ===================== EVERY TILL, EVERY MONTH =====================
   *
   * The till is where the float actually leaves the bank, and a till that has
   * gone quiet is the most important row on the page - so a till the office
   * has registered is printed even when the file never mentions it, with its
   * zeros and the last day it moved, tinted red. Ordered by what it served
   * this month, biggest first.
   */
  /*
   * THE TILL PICTURE, EITHER WAY (v2.9).
   *
   * opt.day draws the bank's NEWEST DAY instead of the month to date: what
   * each till actually put in that day, and its share of the day's total. The
   * month picture is unchanged. Rows and the total line both come from what
   * was ticked, so the total always adds up to the rows above it.
   */
  function tillPng(d, opt) {
    var day = !!(opt && opt.day);
    var M = 60, HEAD = 250, TH = 120, RH = 120, FOOT = 120;
    /* the agent list under the summary: a band per till, then its agents in
     * three columns. Sized so a name is still read from across a room. */
    var AGC = 3, ABAND = 96, AROW = 58, APAD = 26;
    var rows = d.tills || [];
    var named = day && (opt && opt.agents) ? rows.filter(function (o) { return (o.dayAgents || []).length; }) : [];
    var aH = 0;
    named.forEach(function (o) {
      aH += ABAND + Math.ceil((o.dayAgents || []).length / AGC) * AROW + APAD;
    });
    if (named.length) aH += 110;   /* the section's own heading */
    var H = HEAD + TH + RH * (rows.length + 1) + aH + FOOT;
    var cols = [
      { k: 'pos', label: ['TILL (POS)'], w: 330 },
      { k: 'bdo', label: ['HELD BY'], w: 380 },
      { k: 'loc', label: ['WHERE IT SITS'], w: 420 },
      { k: 'agents', label: ['AGENTS', 'SERVED'], w: 190 }
    ].concat(day ? [
      /* OF THEM, NEW - a subset of the column before it, never an addition to
       * it. Labelled "OF THEM" so nobody reads 12 served and 3 new as 15. */
      { k: 'yNew', label: ['OF THEM', 'NEW'], w: 200 },
      { k: 'yValue', label: ['FLOAT THAT DAY', '(TZS)'], w: 380 },
      { k: 'yVol', label: ['TXNS'], w: 180 },
      { k: 'share', label: ['SHARE OF', 'THE DAY'], w: 260 }
    ] : [
      { k: 'mValue', label: ['FLOAT THIS MONTH', '(TZS)'], w: 360 },
      { k: 'mVol', label: ['TXNS'], w: 180 },
      { k: 'yValue', label: ['NEWEST DAY', '(TZS)'], w: 320 },
      { k: 'days', label: ['DAYS', 'WORKED'], w: 190 }
    ]);
    var W = picCols(cols, M);
    /*
     * A CANVAS THE PHONE WILL ACTUALLY MAKE. iOS Safari refuses one over about
     * 16.7 million pixels and hands back a blank image rather than an error -
     * a silently empty PNG is the worst thing this could do, so the picture is
     * refused here and the caller says why. The till picker is the way out.
     */
    if (W * H > 16000000) return null;
    var k = picKit(W, H), g = k.g, text = k.text, font = k.font;
    /* WHERE A PDF PAGE MAY END. Every row boundary this picture draws is
     * collected as it goes, so canvasPdf cuts between rows and never through a
     * name. Costs an array of numbers and saves the office a sliced agent. */
    var brk = [];
    var byKey = {}; cols.forEach(function (c) { byKey[c.k] = c; });
    /* HOW MANY DID NOTHING, counted here from the rows actually being drawn
     * and in the mode they are drawn in. Handed the number by a caller, the
     * total line could say "1 quiet" over a picture with three red rows. */
    var idle = rows.filter(function (o) { return day ? !o.yVol : !o.mVol; }).length;

    picHead(k, W, M, HEAD,
            day ? 'TILL CONTRIBUTION' : 'TILL PERFORMANCE',
            day ? (d.lastText || d.monthName) : d.monthName,
            (d.lastText ? 'Bank file of ' + d.lastText + ' \u00b7 ' : '') + 'printed ' + d.generated);

    var y = HEAD;
    g.fillStyle = '#e8ecf4'; g.fillRect(0, y, W, TH);
    cols.forEach(function (c) {
      var left = (c.k === 'pos' || c.k === 'bdo' || c.k === 'loc');
      var cx = left ? c.x + 16 : c.x + c.w / 2;
      c.label.forEach(function (line, ix) {
        var off = c.label.length > 1 ? (ix ? 20 : -20) : 0;
        text(line, cx, y + TH / 2 + off, c.w - 16, 30, '#14213d', left ? 'left' : 'center', 800);
      });
    });
    y += TH;

    /* one size for the money column(s), the largest that fits the widest figure */
    var moneyKeys = day ? ['yValue'] : ['mValue', 'yValue'];
    var moneyPx = 52;
    (function () {
      var widest = Math.min.apply(null, moneyKeys.map(function (mk) { return byKey[mk].w; })) - 20;
      var vals = rows.concat([d.totals]);
      font(moneyPx, 800);
      while (moneyPx > 26 && vals.some(function (o) {
        return moneyKeys.some(function (mk) { return g.measureText(fmt(o[mk])).width > widest; });
      })) { moneyPx -= 2; font(moneyPx, 800); }
    })();
    /* each till's share of the day, to one decimal while it is small - a till
     * that moved 0.4% of the day reads as 0% otherwise, and looks idle */
    function share(v) {
      var tot = d.fullDay != null ? Number(d.fullDay) : (Number(d.totals.yValue) || 0);
      if (!tot) return '-';
      var p = (Number(v) || 0) / tot * 100;
      return (p > 0 && p < 10 ? p.toFixed(1) : String(Math.round(p))) + '%';
    }
    function cellNum(c, yy, big, small, fill, ink, px) {
      if (fill) { g.fillStyle = fill; g.fillRect(c.x + 6, yy + 8, c.w - 12, RH - 16); }
      text(big, c.x + c.w / 2, yy + RH / 2 - (small ? 14 : 0), c.w - 20, px || 50, ink || '#111111', 'center', 800);
      if (small) text(small, c.x + c.w / 2, yy + RH / 2 + 34, c.w - 20, 26, ink || '#555555', 'center', 600);
    }
    rows.forEach(function (o, ix) {
      var quiet = day ? !o.yVol : !o.mVol;
      g.fillStyle = quiet ? '#fdecea' : (ix % 2 ? '#f6f8fb' : '#ffffff');
      g.fillRect(0, y, W, RH);
      text(String(o.pos), byKey['pos'].x + 16, y + RH / 2 - (o.label ? 14 : 0), byKey['pos'].w - 24, 46, '#14213d', 'left', 800, 26);
      if (o.label) text(String(o.label), byKey['pos'].x + 16, y + RH / 2 + 34, byKey['pos'].w - 24, 26, '#555555', 'left', 600, 20);
      text(o.bdoName || o.bdo || 'NOBODY', byKey['bdo'].x + 16, y + RH / 2, byKey['bdo'].w - 24, 40,
           (o.bdoName || o.bdo) ? '#14213d' : '#a3271b', 'left', 700, 24);
      text(o.location || '-', byKey['loc'].x + 16, y + RH / 2, byKey['loc'].w - 24, 34, '#444444', 'left', 600, 20);
      cellNum(byKey['agents'], y, fmt(day ? o.yAgents : o.agents), '', null, quiet ? '#a3271b' : null);
      if (day) {
        /* a till that brought somebody in for the first time this month is the
         * whole point of the campaign, so the figure is green and not black */
        cellNum(byKey['yNew'], y, fmt(o.yNew || 0), '',
                (o.yNew ? '#dcf5d3' : null), (o.yNew ? '#1d6b2f' : (quiet ? '#a3271b' : '#777777')));
        cellNum(byKey['yValue'], y, fmt(o.yValue), '', null, quiet ? '#a3271b' : null, moneyPx);
        cellNum(byKey['yVol'], y, fmt(o.yVol), '', null, quiet ? '#a3271b' : null);
        cellNum(byKey['share'], y, share(o.yValue), '', null, quiet ? '#a3271b' : null);
      } else {
        cellNum(byKey['mValue'], y, fmt(o.mValue), '', null, quiet ? '#a3271b' : null, moneyPx);
        cellNum(byKey['mVol'], y, fmt(o.mVol), '', null, quiet ? '#a3271b' : null);
        cellNum(byKey['yValue'], y, fmt(o.yValue), o.yAgents ? fmt(o.yAgents) + ' agents' : '', null, null, moneyPx);
        cellNum(byKey['days'], y, fmt(o.activeDays),
            quiet ? (o.lastDay ? 'last ' + picDay(o.lastDay) : 'never') : '', null, quiet ? '#a3271b' : null);
      }
      g.fillStyle = '#d5dbe6'; g.fillRect(M, y + RH - 2, W - 2 * M, 2);
      y += RH;
      brk.push(y);
    });
    g.fillStyle = '#14213d'; g.fillRect(0, y, W, RH);
    text('TOTAL', byKey['pos'].x + 16, y + RH / 2 - 14, byKey['pos'].w - 24, 46, '#ffffff', 'left', 800);
    /* A PICTURE OF SOME OF THE TILLS MUST SAY SO. Read as the whole office it
     * would be a lie, so the count names both numbers whenever any was left off. */
    var all = d.allTills || rows.length;
    text(rows.length + (all > rows.length ? ' of ' + all : '') + ' tills' +
         (idle ? ', ' + idle + (day ? ' did nothing' : ' quiet') : ''),
         byKey['pos'].x + 16, y + RH / 2 + 34, byKey['pos'].w - 24, 26, '#c9d3e6', 'left', 600);
    cellNum(byKey['agents'], y, fmt(day ? d.totals.yAgents : d.totals.agents), '', null, '#ffffff');
    if (day) {
      cellNum(byKey['yNew'], y, fmt(d.totals.yNew || 0), '', null,
              (d.totals.yNew ? '#9ff0ae' : '#ffffff'));
      cellNum(byKey['yValue'], y, fmt(d.totals.yValue), '', null, '#ffffff', moneyPx);
      cellNum(byKey['yVol'], y, fmt(d.totals.yVol), '', null, '#ffffff');
      cellNum(byKey['share'], y, share(d.totals.yValue), '', null, '#ffffff');
    } else {
      cellNum(byKey['mValue'], y, fmt(d.totals.mValue), '', null, '#ffffff', moneyPx);
      cellNum(byKey['mVol'], y, fmt(d.totals.mVol), '', null, '#ffffff');
      cellNum(byKey['yValue'], y, fmt(d.totals.yValue), d.totals.yAgents ? fmt(d.totals.yAgents) + ' agents' : '', null, '#ffffff', moneyPx);
      cellNum(byKey['days'], y, '', '', null, '#ffffff');
    }
    y += RH;
    brk.push(y);
    var tableEnd = y;   /* past here a page is agent names, not table rows */

    /*
     * ===== AND EVERY AGENT, BY NAME =====
     *
     * The summary says a till moved 2.4m yesterday. The question that always
     * came next was WHO, and the answer used to mean opening the CRDB screen
     * and reading it off a phone. It is on the picture now: biggest first, the
     * account beside the name because two agents can share a name, and the
     * first-timers marked so the campaign can be read off the same sheet.
     */
    if (named.length) {
      brk.push(y);
      text('WHO THEY SERVED', M, y + 56, W - 2 * M - 800, 44, '#14213d', 'left', 800);
      text('Every agent the bank\'s file shows each till serving on this day, biggest first.',
           W - M, y + 56, 790, 28, '#555555', 'right', 600);
      y += 110;
      named.forEach(function (o) {
        var list = o.dayAgents || [];
        brk.push(y);
        /* the till's own band: who holds it, and what the list below adds to */
        g.fillStyle = '#14213d'; g.fillRect(M, y, W - 2 * M, ABAND);
        text(String(o.pos) + (o.label ? '  \u00b7  ' + o.label : ''), M + 22, y + ABAND / 2 - 15,
             (W - 2 * M) * 0.52, 36, '#ffffff', 'left', 800, 22);
        text(o.bdoName || o.bdo || 'NOBODY', M + 22, y + ABAND / 2 + 24, (W - 2 * M) * 0.52, 26,
             (o.bdoName || o.bdo) ? '#c9d3e6' : '#ffb4a8', 'left', 600, 18);
        text(fmt(list.length) + ' agents' + (o.yNew ? '  \u00b7  ' + fmt(o.yNew) + ' new' : '') +
             '  \u00b7  ' + fmt(o.yValue) + ' TZS',
             W - M - 22, y + ABAND / 2, (W - 2 * M) * 0.44, 34, '#ffffff', 'right', 800, 20);
        y += ABAND;
        var colW = (W - 2 * M) / AGC;
        var lines = Math.ceil(list.length / AGC);
        /* a long till runs past one page on its own, so every row of names is
         * offered as a cut too - the three columns are read downwards and all
         * three cut at the same line */
        for (var li = 1; li < lines; li++) brk.push(y + li * AROW);
        list.forEach(function (ag, ix) {
          /* down the first column, then the second - a list is read downwards */
          var ci = Math.floor(ix / lines), ri = ix % lines;
          var cx = M + ci * colW, cy = y + ri * AROW;
          if (ri % 2) { g.fillStyle = '#f6f8fb'; g.fillRect(cx, cy, colW - 10, AROW); }
          if (ag['new']) { g.fillStyle = '#dcf5d3'; g.fillRect(cx, cy, 10, AROW); }
          var moneyW = 230;
          text(String(ag.name || ag.acc), cx + 22, cy + AROW / 2 - 10, colW - moneyW - 50, 26,
               '#14213d', 'left', 700, 16);
          text(String(ag.acc) + (ag.vol ? '  \u00b7  ' + fmt(ag.vol) + (ag.vol === 1 ? ' txn' : ' txns') : '') +
               (ag['new'] ? '  \u00b7  NEW' : ''),
               cx + 22, cy + AROW / 2 + 15, colW - moneyW - 50, 20,
               ag['new'] ? '#1d6b2f' : '#777777', 'left', 600, 14);
          text(fmt(ag.value), cx + colW - 32, cy + AROW / 2, moneyW, 28, '#111111', 'right', 800, 16);
        });
        y += lines * AROW + APAD;
        brk.push(y);
      });
    }

    var ky = y + FOOT / 2;
    text(day
      ? 'NEW is those of the day\'s agents who had not transacted at all this month before it. A till that moved nothing is in red; the share is of the WHOLE day, every till included.'
      : 'A till with no transaction this month is printed in red, with the last day it moved.',
      M, ky, W - 2 * M - 700, 30, '#555555', 'left', 600);
    text(day
      ? 'One day only, from the bank\'s own daily file.'
      : 'Month to date, from the bank\'s own daily file.',
      W - M, ky, 650, 30, '#555555', 'right', 600);
    /* what a multi-page PDF of this picture reprints at the top of page two
     * and after: the letterhead always, the column headings only while the
     * pages are still inside the table those headings belong to */
    k.cv._wide = true;   /* a wide table, whatever the agent list does to its height */
    k.cv._head = HEAD;
    k.cv._head2 = TH;
    k.cv._head2To = tableEnd;
    k.cv._breaks = brk;
    return k.cv;
  }

  /*
   * ===================== TAKING A PICTURE OUT =====================
   *
   * A canvas leaves this app two ways. PNG is the one that matters - it goes
   * straight into a WhatsApp group and needs nothing installed. PDF is for
   * the file that gets printed or attached to a board paper, and it is drawn
   * from the very same canvas, so the two can never disagree.
   *
   * The PDF library is fetched async like the spreadsheet one and the app is
   * perfectly usable without it; if it has not landed, the man is told to
   * take the PNG rather than left looking at a button that does nothing.
   */
  function pdfReady() {
    if (window.jspdf && window.jspdf.jsPDF) return true;
    toast(t('The PDF library has not arrived yet - take the PNG, or try again in a moment'), 'warn');
    return false;
  }
  function canvasPng(cv, name) {
    cv.toBlob(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name + '.png';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }, 'image/png');
  }
  /*
   * THE PDF: ONE PICTURE, AS MANY PAGES AS IT TAKES (v2.12).
   *
   * A day's till contribution with every agent named is a very tall picture.
   * Squeezed onto a single A4 it came out at a tenth of its drawn size - the
   * figures were all there and nobody could read one of them, which is the
   * same as not having them. So when the picture will not fit, it is laid out
   * at the WIDTH of the page - the size it was drawn to be read at - and cut
   * down its height across as many pages as that takes. A picture that does
   * fit is still one centred page, exactly as before.
   *
   * Two things make the result a document rather than a pile of strips:
   *
   *   - THE LETTERHEAD IS REPRINTED at the top of every page after the first,
   *     and the column headings with it while the pages are still inside the
   *     table they belong to. A sheet of figures with no title and no headings
   *     is a sheet of numbers, and these go into board papers.
   *   - THE CUT IS TAKEN WHERE THE PICTURE SAYS IT MAY BE. A picture hands
   *     over the row boundaries it drew (cv._breaks); the page ends at the last
   *     one that fits, so a name is never sliced through the middle. A picture
   *     that nominates none is cut square, which is no worse than today.
   */
  function canvasPdf(cv, name) {
    if (!pdfReady()) return;
    /*
     * WHICH WAY UP, and the trap in guessing it from the shape of the canvas.
     *
     * These pictures are WIDE TABLES - eight or nine columns that have to be
     * read across. The shape of the canvas says nothing about that, because a
     * long list of agent names underneath makes the very same table "tall",
     * and a tall canvas used to be printed down a portrait page. It fitted,
     * which is exactly why nobody caught it: portrait is 559pt wide against
     * landscape's 806, so a 2,460px picture came out at 0.23 of its drawn size
     * and the agent names printed at six point. Legible is not the same as
     * present. So a picture now SAYS which way it belongs (cv._wide) and the
     * guess is only the fallback.
     */
    var wide = cv._wide === undefined ? cv.width >= cv.height * 1.1 : !!cv._wide;
    var pw = wide ? 842 : 595, ph = wide ? 595 : 842, m = 18;
    var sw = pw - 2 * m, sh = sw * cv.height / cv.width;
    var pdf = new window.jspdf.jsPDF({ orientation: wide ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    if (sh <= ph - 2 * m) {
      pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', (pw - sw) / 2, (ph - sh) / 2, sw, sh);
      pdf.save(name + '.pdf');
      return;
    }

    var scale = sw / cv.width;                      /* points per source pixel */
    var foot = 16;                                  /* room for "Page 2 of 5" */
    var avail = ph - 2 * m - foot;                  /* points of page a slice may use */
    var pageSrc = avail / scale;                    /* and that in source pixels */
    /* the strips reprinted on later pages: the letterhead always, the column
     * headings only while the pages are still inside the table. A heading that
     * would eat half the page is not reprinted at all - better a bare page of
     * rows than two lines of rows under a heading. */
    var head = Math.max(0, Math.min(Number(cv._head) || 0, cv.height));
    var head2 = Math.max(0, Number(cv._head2) || 0);
    var head2To = Math.max(0, Number(cv._head2To) || 0);
    if ((head + head2) * scale > avail * 0.5) { head2 = 0; head2To = 0; }
    if (head * scale > avail * 0.5) head = 0;
    var breaks = (cv._breaks || []).slice().sort(function (a, b) { return a - b; });

    /* where each page starts and ends in the source picture */
    var pages = [], y = 0, guard = 0;
    while (y < cv.height && guard++ < 400) {
      var room = pageSrc - (y > 0 ? head + (y < head2To ? head2 : 0) : 0);
      var end = y + room, best = 0;
      if (end >= cv.height) {
        end = cv.height;
      } else {
        for (var i = 0; i < breaks.length; i++) {
          if (breaks[i] > y + room) break;
          if (breaks[i] > y) best = breaks[i];
        }
        if (best > y) end = best;
      }
      if (end <= y) break;                          /* never loop on a nothing slice */
      pages.push([y, end]);
      y = end;
    }

    var cut = document.createElement('canvas'), cg = cut.getContext('2d');
    pages.forEach(function (pg, ix) {
      if (ix) pdf.addPage();
      var h1 = ix ? head : 0;
      var h2 = (ix && head2 && pg[0] < head2To) ? head2 : 0;
      var bodyH = pg[1] - pg[0];
      cut.width = cv.width; cut.height = h1 + h2 + bodyH;
      cg.fillStyle = '#ffffff'; cg.fillRect(0, 0, cut.width, cut.height);
      if (h1) cg.drawImage(cv, 0, 0, cv.width, h1, 0, 0, cv.width, h1);
      if (h2) cg.drawImage(cv, 0, head, cv.width, h2, 0, h1, cv.width, h2);
      cg.drawImage(cv, 0, pg[0], cv.width, bodyH, 0, h1 + h2, cv.width, bodyH);
      pdf.addImage(cut.toDataURL('image/jpeg', 0.92), 'JPEG', m, m, sw, cut.height * scale);
      /* numbered, because a board paper gets put down and picked up again */
      pdf.setFontSize(8); pdf.setTextColor(120);
      pdf.text('Page ' + (ix + 1) + ' of ' + pages.length, pw - m, ph - 7, { align: 'right' });
    });
    pdf.save(name + '.pdf');
  }
  function scorecardXlsx(d) {
    var used = {};
    var bad = '[]:*?/' + String.fromCharCode(92);
    function sheetName(s) {
      var n = String(s).split('').map(function (ch) { return bad.indexOf(ch) >= 0 ? ' ' : ch; }).join('').trim().slice(0, 28) || 'Sheet';
      var b = n, i = 2;
      while (used[n.toLowerCase()]) n = b.slice(0, 25) + ' ' + (i++);
      used[n.toLowerCase()] = true;
      return n;
    }
    function sumRow(name, branches, o) {
      return [name, branches,
        o.score === null || o.score === undefined ? '' : o.score / 100,
        o.agents,
        o.served, o.agents ? o.served / o.agents : 0, o.agents - o.served,
        o.visited, o.agents ? o.visited / o.agents : 0, o.apk,
        o.float === null || o.float === undefined ? '' : o.float,
        o.accelTarget, o.accelDone, o.accelTarget ? o.accelDone / o.accelTarget : 0, o.accelTarget - o.accelDone,
        o.woken, o.lost, o.woken - o.lost, o.activeNow, o.inactiveNow];
    }
    /* a share is a share and a count is a count - the sheet says so itself,
     * so nobody has to format a column by hand (v2.6) */
    var N = '#,##0', P = '0%';
    var SUM = [['BDO', 24, ''], ['Branch', 30, ''], ['Score', 10, P], ['Agents', 10, N],
               ['Served', 10, N], ['Served %', 10, P], ['Not Served', 12, N],
               ['Visited', 10, N], ['Visited %', 11, P], ['APK Updated', 13, N],
               ['Float Served', 14, N], ['Accel Target', 13, N], ['Accel Achieved', 15, N],
               ['Accel %', 10, P], ['Accel Pending', 14, N], ['Inactive to Active', 17, N],
               ['Active to Inactive', 17, N], ['Net Active', 11, N], ['Active', 10, N], ['Inactive', 10, N]];
    var rows = (d.officers || []).map(function (o) { return sumRow(o.name, (o.branches || []).join(', '), o); });
    rows.push(sumRow('TOTAL', (d.officers || []).length + ' BDOs', d.totals));
    if (d.vacant && d.vacant.agents) {
      rows.push(sumRow('UNALLOCATED BRANCHES', (d.vacant.branches || []).join(', '),
                       Object.assign({}, d.vacant, { score: null })));
    }
    var notes = [];
    if (d.floatFrom) notes.push((d.actFromFile ? 'Float served and activeness' : 'Float served') +
      ' from the performance file uploaded ' + d.floatFrom.at + '.' +
      (d.actFromFile ? ' Activeness compares that file\'s previous-month and this-month columns.' : ''));
    var WN = { serving: 'Served', float: 'Float', visits: 'Visits', apk: 'APK', activeness: 'Activeness', accel: 'Txn Acceleration' };
    var wl = Object.keys(d.weights || {}).filter(function (k) { return Number(d.weights[k]) > 0; })
      .map(function (k) { return (WN[k] || k) + ' ' + d.weights[k] + '%'; });
    notes.push(wl.length ? 'Score weights (office monthly targets): ' + wl.join(', ') + '.'
                         : 'Office monthly target weights are not set for ' + d.monthName + ' - no scores.');
    var sheets = [{
      name: sheetName('Summary'),
      title: 'BDO PERFORMANCE REPORT \u2013 ' + String(d.monthName || '').toUpperCase(),
      sub: 'HARDWARE SUPERMARKETS \u2013 CRDB SUPER AGENT   \u00b7   Date: ' + d.generated,
      cols: SUM.map(function (c) { return { h: c[0], w: c[1], fmt: c[2], align: c[2] ? 'c' : '' }; }),
      rows: rows, band: true, freeze: 2, notes: notes,
      /* the office line, and the branches nobody holds, are not officers */
      cellStyle: function (i, v, row) {
        return (row[0] === 'TOTAL' || row[0] === 'UNALLOCATED BRANCHES')
          ? { bold: true, fill: XLC.sect } : null;
      }
    }];

    /* one sheet per BDO: his score, then every agent in his branches */
    var per = {};
    (d.rows || []).forEach(function (a) { (per[a.o] = per[a.o] || []).push(a); });
    var HEAD = [['No.', 5], ['Agent Acc', 16], ['Agent Name', 30], ['Phone', 14], ['Branch', 16], ['Location', 26],
                ['Served', 9], ['Served By', 18], ['Visited', 8], ['APK', 6], ['Float Served', 14, N],
                ['Status (Start)', 13], ['Status (Now)', 13], ['Change', 9],
                ['Withdraw Target', 15, N], ['Withdraw Txns', 14, N], ['Balance', 9, N], ['Acceleration', 13]];
    function cap(s) { s = String(s || ''); return s ? s.charAt(0) + s.slice(1).toLowerCase() : ''; }
    function agentSheet(title, branchLine, list, o) {
      var pre = [];
      if (o.scoreKpis) {
        /* 'Achieved' for activeness is the NET - woken less fallen asleep -
           so the row must not be headed with one half of it */
        var KN = { serving: 'Served', float: 'Float', visits: 'Visits', apk: 'APK Updated',
                   activeness: 'Net Active (woken - fell asleep)', base: 'Base Growth', accel: 'Transaction Acceleration' };
        pre.push({ cells: ['KPI', 'Target', 'Achieved', 'Weight', 'Score'], bold: true, fill: XLC.sect });
        Object.keys(o.scoreKpis).forEach(function (k) {
          var q = o.scoreKpis[k];
          if (!Number(q.weight)) return;
          pre.push({ cells: [KN[k] || k, Number(q.target) || 0, Number(q.actual) || 0, Number(q.weight) / 100,
                             q.pct === null || q.pct === undefined ? '' : Number(q.pct) / 100],
                     fmts: ['', N, N, P, P] });
        });
        pre.push({ cells: ['Overall Score', '', '', '', o.score === null || o.score === undefined ? '' : o.score / 100],
                   fmts: ['', '', '', '', P], bold: true });
      } else if (o.agents !== undefined && o.score === undefined) {
        /* unallocated: nobody to score, so just the counts */
        pre.push({ cells: ['Agents', o.agents], fmts: ['', N] });
        pre.push({ cells: ['Served', o.served], fmts: ['', N] });
        pre.push({ cells: ['Visited', o.visited], fmts: ['', N] });
      } else {
        pre.push({ cells: ['Weights not set for this month.'] });
      }
      return {
        name: sheetName(title), title: title,
        sub: branchLine + '   \u00b7   Month: ' + d.monthName,
        cols: HEAD.map(function (h) {
          return { h: h[0], w: h[1], fmt: h[2] || '', align: (h[2] || h[1] <= 13) ? 'c' : '' };
        }),
        rows: list.map(function (a, i) {
          var acc = a.wt == null ? '' : (a.wl === 0 ? 'Achieved' : 'Pending');
          return [i + 1, a.acc, a.name, a.phone, a.branch, a.loc,
            a.srv ? 'YES' : (a.srvFlag ? 'FLAGGED' : 'NO'), a.srv || a.srvFlag || '',
            a.vis ? 'YES' : 'NO', a.apk ? 'YES' : 'NO', a.flt || 0,
            cap(a.a0) || 'No status', cap(a.a1) || 'No status', a.chg === 'WOKEN' ? 'Woken' : a.chg === 'LOST' ? 'Lost' : '',
            a.wt == null ? '' : a.wt, a.wx == null ? '' : a.wx, a.wl == null ? '' : a.wl, acc];
        }),
        band: true, freeze: 3, pre: pre,
        /* NO and Lost in red, YES and Woken in green: the eye finds the work */
        cellStyle: function (i, v) {
          if (i < 6 || i > 17) return null;
          if (v === 'NO' || v === 'Lost' || v === 'Pending') return { bold: true, color: XLC.red };
          if (v === 'YES' || v === 'Woken' || v === 'Achieved') return { bold: true, color: XLC.green };
          if (v === 'FLAGGED') return { bold: true, color: XLC.purple };
          return null;
        }
      };
    }
    (d.officers || []).forEach(function (o) {
      sheets.push(agentSheet(String(o.name).toUpperCase(),
        'Branch: ' + ((o.branches || []).join(', ') || '-'), per[o.bdo] || [], o));
    });
    if (per[''] && per[''].length) {
      sheets.push(agentSheet('UNALLOCATED BRANCHES',
        'Branch: ' + ((d.vacant.branches || []).join(', ') || '-'), per[''], d.vacant));
    }
    return sheets;
  }

  /* The month comes from the window's own month box - this panel used to
   * carry a second one of its own, two month pickers on one screen (v2.5). */
  function reportPanelHtml() {
    return '<div class="panel"><h2>' + svg('download') + t('Prepared reports') + '</h2>' +
      '<p class="note">' + t('The agent workbook, ready to send: totals against the network, the breakdown by branch, and every agent with his serving, visiting and activeness. Ordered by priority - the highest-earning agents first - without printing what any of them earns.') + '</p>' +
      '<div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap">' +
      '<button class="btn" data-action="repOverall">' + svg('download') + ' ' + t('Overall (all BDOs)') + '</button>' +
      '<div class="field"><label>' + t('One officer') + '</label><select id="repBdo"></select></div>' +
      '<button class="ghost" data-action="repOne">' + svg('download') + ' ' + t('That officer') + '</button>' +
      '<button class="ghost" data-action="repAll">' + svg('download') + ' ' + t('Every officer, one file each') + '</button>' +
      '</div>' +
      '</div>';
  }
  function reportBdosLoad() {
    var sel = elById('repBdo'); if (!sel) return;
    api('bdos', { qs: '&month=' + (state._repMonth || state.openMonth || curMonth()), silent: true })
      .then(function (d) {
        var list = (d.rows || d.bdos || []);
        sel.innerHTML = list.map(function (b) {
          return '<option value="' + esc(b.bdo || b.username) + '">' + esc(b.name || b.bdo) + '</option>';
        }).join('');
      }, function () {});
  }
  /* one file per officer, fetched one after another so a slow host is not hit
   * with six heavy reports at once */
  function reportAll() {
    var sel = elById('repBdo');
    var list = sel ? Array.prototype.slice.call(sel.options).map(function (o) { return o.value; }) : [];
    if (!list.length) { toast(t('No officers to report on'), 'warn'); return; }
    var i = 0;
    (function next() {
      if (i >= list.length) { toast(list.length + ' ' + t('reports downloaded'), 'ok'); return; }
      agentReportDownload(list[i++]);
      setTimeout(next, 1200);
    })();
  }

  function viewUpload(v) {
    var sel = state._upKind || 'performance';
    var def = UPLOAD_KINDS.filter(function (x) { return x.k === sel; })[0] || UPLOAD_KINDS[0];
    state._upKind = def.k;

    var chips = UPLOAD_KINDS.map(function (x) {
      return '<button class="role-chip' + (x.k === def.k ? ' active' : '') + '" data-action="upKind" data-k="' + x.k + '">' +
        svg(x.icon) + ' ' + esc(t(x.label)) +
        (x.scores ? ' <span class="pill bad">' + t('scores') + '</span>' : '') + '</button>';
    }).join('');

    v.innerHTML =
      '<h1 class="page-title">' + t('Database Upload') + '</h1>' +
      '<p class="page-sub">' + t('Every office file comes in here. Pick what kind it is - only the performance file scores anybody or raises a flag.') + '</p>' +

      '<div class="panel"><h2>' + svg('upload') + t('What are you uploading?') + '</h2>' +
      '<div class="row" style="gap:8px;margin-bottom:10px">' + chips + '</div>' +
      '<div class="panel" style="margin:0;border-color:' + (def.scores ? 'var(--bad)' : 'var(--line)') + '">' +
      '<b>' + svg(def.icon) + ' ' + esc(t(def.label)) + '</b>' +
      (def.scores
        ? ' <span class="pill bad">' + t('This file scores and flags') + '</span>'
        : ' <span class="pill ok">' + t('Updates the database only - never scores, never flags') + '</span>') +
      '<p class="note" style="margin:6px 0 0">' + esc(t(def.hint)) + '</p>' +
      '<p class="note" style="margin:6px 0 0"><b>' + t('Columns') + ':</b> ' + esc(def.cols) + '</p></div>' +

      /* WHAT IS IN THE SYSTEM NOW - printed above the button, because the one
       * question the office could not answer was how old the standing list is */
      (def.k === 'highearners'
        ? '<div id="heStat" style="margin-top:10px"><span class="note">' + t('Loading') + '...</span></div>'
        : '') +

      '<div class="row" style="margin-top:10px">' +
      '<div class="field"><label>' + t('Month') + '</label><input id="upMonth" type="month" value="' + esc(state.openMonth || curMonth()) + '"></div>' +
      (def.k === 'performance' ? '<div class="field"><label>' + t('Week') + '</label><input id="upWeek" maxlength="40" placeholder="e.g. W1"></div>' : '') +
      '<div class="field"><label>' + t('Label') + ' (' + t('optional') + ')</label><input id="upLabel" maxlength="160" placeholder="' + esc(t('e.g. August baseline')) + '"></div>' +
      '<div class="field"><label>' + t('Excel file') + ' (.xlsx)</label><input id="upFile" type="file" accept=".xlsx,.xls,.csv"></div>' +
      /* the final file decides the month's float - the OM says when this is it */
      (def.k === 'performance'
        ? '<label class="kchip todo" style="cursor:pointer;align-self:flex-end;min-height:38px">' +
          '<input type="checkbox" id="upFinal" style="accent-color:var(--fire2);margin-right:6px">' +
          t('This is the final file for the month') + '</label>'
        : '') +
      (can('upload', 'e')
        ? '<button class="btn" data-action="doUpload">' + svg('upload') + ' ' + t('Upload') + '</button>' +
          (def.k === 'performance' ? '<button class="ghost" data-action="loadDemo">' + t('Load demo data') + '</button>' : '')
        : '<span class="note">' + t('View only.') + '</span>') +
      '</div>' +
      /* the result of the last import, with its own dismiss - a summary that
       * cannot be cleared looks like it is still happening */
      '<div id="upResult" class="note" style="margin-top:12px"></div>' +
      '<div class="row" style="margin-top:6px"><button class="ghost mini" data-action="upClear">' + t('Clear result') + '</button></div>' +
      '</div>';
    if (def.k === 'highearners') heStatusLoad();
  }
  /*
   * ===================== THE STANDING HIGH-EARNER LIST (v2.12) =====================
   *
   * The bands decide which agents the whole field chases first, and the list is
   * replaced by hand - so nothing stopped a September list from quietly driving
   * December's round, and no screen said when it came in. This is that answer,
   * printed above the upload button: how many agents, out of which column of
   * the file, who uploaded it, and how they fell across A to E.
   *
   * THE SPREAD IS THE CHECK. An empty A, B and C over a thousand agents is not
   * a quiet month - it is the dealer's fifth of the commission being read in
   * place of the agent's own figure, which is how this list was built until
   * now. The screen says so in words rather than leaving the OM to notice.
   */
  function heStatusLoad() {
    api('high_earners_status').then(function (d) {
      state._heStat = d;
      var b = elById('heStat'); if (b) b.innerHTML = heStatusHtml(d);
    }, function (e) {
      var b = elById('heStat'); if (b) b.innerHTML = '<span class="note">' + esc(e.message) + '</span>';
    });
  }
  function heStatusHtml(d) {
    if (!d || !d.count) {
      return '<div class="panel" style="margin:0;border-color:var(--bad)">' +
        '<b>' + svg('flame') + ' ' + t('No high-earner list in the system') + '</b>' +
        '<p class="note" style="margin:6px 0 0">' +
        t('Every agent reads LIST F and no BDO has a priority order until a file is uploaded here.') +
        '</p></div>';
    }
    var B = d.bands || {};
    var chips = ['A', 'B', 'C', 'D', 'E'].map(function (k) { return bandPill(k, Number(B[k]) || 0); }).join(' ');
    var topBare = !(Number(B.A) || Number(B.B) || Number(B.C));
    var warn = '';
    if (topBare) {
      /* the diagnosis, not just the symptom */
      warn += '<p class="note" style="margin:8px 0 0"><span class="pill bad">' + t('Check this') + '</span> ' +
        t('Not one agent reached LIST A, B or C. That is what reading the dealer\'s share instead of the agent\'s TOTAL COMMISSION looks like - upload the file again and the bands will spread.') + '</p>';
    }
    if (d.stale) {
      warn += '<p class="note" style="margin:8px 0 0"><span class="pill fire">' + t('Older than this month') + '</span> ' +
        t('This list came in last month or earlier. The field is being sent after that month\'s money.') + '</p>';
    }
    return '<div class="panel" style="margin:0;border-color:' + (topBare || d.stale ? 'var(--fire2)' : 'var(--line)') + '">' +
      '<b>' + svg('flame') + ' ' + t('The list the system is using now') + '</b>' +
      '<div class="kchips" style="margin:8px 0 0">' +
        '<span class="pill ok">' + fmt(d.count) + ' ' + t('agents') + '</span>' +
        '<span class="pill' + (/total/i.test(d.col || '') ? ' ok' : ' fire') + '">' +
          (d.col ? t('banded on') + ' ' + esc(d.col) : t('column not recorded - uploaded before v2.12')) + '</span>' +
        '<span class="pill dim">' + (d.by ? esc(d.by) + ' \u00b7 ' : '') + esc(dayText(d.at, true) || '-') + '</span>' +
        '<span class="pill dim">' + t('biggest') + ' ' + fmt(Math.round(d.top || 0)) + '</span>' +
      '</div>' +
      '<div class="kchips" style="margin:8px 0 0">' + chips + '</div>' +
      warn + '</div>';
  }
  function readExcel(fileInput, cb) {
    var f = fileInput.files && fileInput.files[0];
    if (!f) { toast('Choose an Excel file first', 'warn'); return; }
    var rd = new FileReader();
    rd.onload = function (e) {
      try {
        if (!xlsxReady()) return;
        var wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
        var rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        cb(rows);
      } catch (err) { toast('Could not read that file: ' + err.message, 'err'); }
    };
    rd.readAsArrayBuffer(f);
  }
  /* One button, five destinations. The kind chosen above decides which endpoint
   * the rows go to and what the file is allowed to change. */
  function doUpload() {
    var kind = state._upKind || 'performance';
    var box = elById('upResult');
    /* marking the final file switches the month's float to this file - ask once */
    var finBox = elById('upFinal');
    if (kind === 'performance' && finBox && finBox.checked) {
      var mm = elById('upMonth') ? elById('upMonth').value : '';
      if (!window.confirm(t('Upload this as the FINAL performance file for') + ' ' + mm + '? ' +
          t('Float on the BDO report will come from this file from now on.'))) return;
    }
    readExcel(elById('upFile'), function (rows) {
      box.innerHTML = '<span class="note">' + t('Importing') + ' ' + fmt(rows.length) + ' ' + t('rows...') + '</span>';
      if (kind === 'highearners') {
        api('high_earners_upload', { body: { rows: rows } })
          .then(function (d) {
            var B = d.bands || {};
            box.innerHTML = '<span class="pill ok">' + fmt(d.count) + ' ' + t('high earners saved') + '</span> ' +
              '<span class="pill dim">' + t('banded on') + ' ' + esc(d.col || '') + '</span> ' +
              (d.skipped ? '<span class="pill dim">' + fmt(d.skipped) + ' ' + t('under 50K, left off') + '</span> ' : '') +
              '<div class="kchips" style="margin:8px 0 0">' +
              ['A', 'B', 'C', 'D', 'E'].map(function (k) { return bandPill(k, Number(B[k]) || 0); }).join(' ') +
              '</div><p class="note" style="margin:6px 0 0">' +
              t('BDOs now see the not-served ones on their priority list.') + '</p>';
            toast(fmt(d.count) + ' ' + t('high earners saved'), 'ok');
            heStatusLoad();   /* the standing list above is now this file */
          })
          .catch(function (e) { box.innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
        return;
      }
      if (kind === 'commission') {
        api('commission_upload', { body: { month: elById('upMonth').value, rows: rows } })
          .then(function (d) {
            box.innerHTML = '<span class="pill ok">' + fmt(d.rows || d.count || rows.length) + ' ' + t('commission rows saved') + '</span> ' +
              t('Open Commission & Months to calculate the release.');
            toast(t('Commission file saved'), 'ok');
          })
          .catch(function (e) { box.innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
        return;
      }
      var fin = elById('upFinal');
      api('upload_weekly', { body: {
        month: elById('upMonth').value,
        week: elById('upWeek') ? elById('upWeek').value : '',
        label: elById('upLabel') ? elById('upLabel').value : '',
        final: fin && fin.checked ? '1' : '',
        mode: kind, rows: rows
      } })
        .then(function (d) { box.innerHTML = uploadSummary(d); toast(t('Upload complete'), 'ok'); })
        .catch(function (e) { box.innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
    });
  }
  function loadDemo() {
    var rows = [], bdos = ['John', 'Mary', 'Peter'], branches = ['Kaloleni', 'Sakina', 'Njiro', 'Sokoni', 'Central'];
    for (var i = 1; i <= 12; i++) {
      var served = i % 3 !== 0;
      rows.push({
        'Agent Account': '01527' + (100000 + i), 'Agent Name': 'Demo Agent ' + i, 'BDO': bdos[i % 3],
        'Phone': '07' + (10000000 + i * 137), 'Branch': branches[i % 5],
        'Float Served': served ? 50000 + i * 1000 : 0, 'Agent Visit': served ? 'YES' : 'NO',
        'APK Update': i % 2 === 0 ? 'YES' : 'NO', 'Agent Activeness': served ? 'Active' : 'Dormant',
        'SA Commission': served ? 12500000 : 0, 'Served Status': served ? 'SERVED' : 'NOT_SERVED'
      });
    }
    api('upload_weekly', { body: { month: elById('upMonth').value, week: 'W1', rows: rows } })
      .then(function (d) { elById('upResult').innerHTML = uploadSummary(d); toast('Demo data loaded', 'ok'); })
      .catch(function (e) { elById('upResult').innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
  }
  function uploadSummary(d) {
    var KINDNAME = { performance: 'weekly performance', fixed: 'monthly database baseline',
                     location: 'physical locations', priority: 'priority base' };
    var s = 'Imported <b>' + fmt(d.rows) + '</b> rows into ' + esc(d.month) +
            ' as <b>' + esc(t(KINDNAME[d.mode] || d.mode || 'performance')) + '</b>' +
            (d.final ? ' <span class="pill ok">' + t('FINAL FILE') + '</span>' : '');
    s += d.scoring
      ? ': ' + fmt(d.served) + ' served. BDOs: <b>' + (d.bdos || []).map(esc).join(', ') + '</b>.'
      : '. <span class="pill ok">' + t('No scores and no flags from this file') + '</span>';
    if (d.newAgents) s += ' <span class="pill fire">' + fmt(d.newAgents) + ' ' + t('new agents added') + '</span> ' +
      t('- BDOs can claim them under NEW in My Agent Base.');
    if (d.createdBdos && d.createdBdos.length) s += ' New BDO accounts: ' + d.createdBdos.map(esc).join(', ') + ' (password imani123).';
    if (d.flagged) s += ' <span class="pill bad">' + d.flagged + ' flag' + (d.flagged > 1 ? 's' : '') + ' raised</span> (a BDO claim the month\'s files do not back - see Flags).';
    /* v1.95: THE FILE DECIDES - what it took off because it does not show it */
    var kc = d.kpiCleared;
    var kcN = kc ? (kc.served || 0) + (kc.visit || 0) + (kc.apk || 0) + (kc.active || 0) : 0;
    if (kcN) {
      s += '<div class="note" style="margin-top:6px"><span class="pill gold">' + fmt(kcN) + ' ' + t('ticks cleared') + '</span> ' +
        t('This file does not show them, so they no longer count') + ': ' +
        [['served', t('served')], ['visit', t('visits')], ['apk', 'APK'], ['active', t('woken')]]
          .filter(function (p) { return kc[p[0]]; })
          .map(function (p) { return fmt(kc[p[0]]) + ' ' + p[1]; }).join(', ') +
        '. ' + t('Erasing this upload puts them back.') + '</div>';
    }
    /* v2.6.1: what the bank's own daily file answered for */
    if (d.bankKept || d.bankCredited) {
      s += '<div class="note" style="margin-top:6px"><span class="pill ok">' +
        t("The bank's own file stands") + '</span> ' +
        (d.bankKept ? fmt(d.bankKept) + ' ' + t('served ticks this file does not show were kept - CRDB shows those agents transacting this month.') + ' ' : '') +
        (d.bankCredited ? fmt(d.bankCredited) + ' ' + t('more agents were marked served from the bank\'s file.') : '') +
        '</div>';
    }
    /* v1.97: the acceleration ticks, checked against this file */
    var ak = d.accelChecked;
    if (ak && (ak.confirmed || ak.short || ak.nofile)) {
      s += '<div class="note" style="margin-top:6px"><b>' + t('Acceleration ticks checked against this file') + ':</b> ' +
        '<span class="pill ok">' + fmt(ak.confirmed) + ' ' + t('confirmed') + '</span> ' +
        '<span class="pill bad">' + fmt(ak.short) + ' ' + t('still short') + '</span>' +
        (ak.nofile ? ' <span class="pill dim">' + fmt(ak.nofile) + ' ' + t('not in the file') + '</span>' : '') + '</div>';
    }
    if (d.scoring && d.decides === false) {
      s += '<div class="note" style="margin-top:6px">' +
        t('A file ticked as final is already in for this month, so nothing was cleared against this one.') + '</div>';
    }
    /* blank SA STATION cells were counted into the home station rather than
     * dropped - say so, so the file can be fixed at source */
    if (d.blankStation) {
      s += '<div class="note" style="margin-top:6px"><span class="pill gold">' + fmt(d.blankStation) + ' ' + t('rows had no SA STATION') + '</span> ' +
        t('counted as') + ' <b>' + esc(d.homeStation || '') + '</b> ' + t('so nothing drops out of that station\'s attainment - fix the column in the file when you can.') + '</div>';
    }
    /* WHICH STANDARD THE WAKES WERE JUDGED AGAINST.
     * Activeness is scored from the base file - the month's standing
     * photograph. If it has not been uploaded yet the app falls back to the
     * previous-activeness column inside the performance file, which still
     * works but lets the file being judged supply its own standard. Say so
     * at the moment it happens, while the OM can still fix it.
     */
    /* THE BASE FILE SET THIS MONTH'S TARGETS - say what each officer got */
    if (d.targetsFixed && d.targetsFixed.length) {
      s += '<div class="note" style="margin-top:6px"><b>' + t('Targets fixed for the month from each BDO\'s branch list') + ':</b> ' +
        d.targetsFixed.map(function (x) {
          return esc(x.name) + ' ' + fmt(x.agents) + ' ' + t('agents') + ' (' + fmt(x.inactive) + ' ' + t('inactive') +
            ', ' + fmt(x.accel) + ' ' + t('with a withdraw target') + ')';
        }).join(' &middot; ') + '. ' + t('Set the weights on the Targets screen.') + '</div>';
    }
    /* THE BASE FILE'S ACTIVENESS, beside what the app now holds - the two
     * numbers the OM compares, on one line, the moment the upload finishes */
    var ac = d.activeness;
    if (ac && ac.file) {
      s += '<div class="note" style="margin-top:6px"><b>' + t('Activeness in this file') + ':</b> ' +
        '<span class="pill ok">' + fmt(ac.file.ACTIVE) + ' ' + t('active') + '</span> ' +
        '<span class="pill bad">' + fmt(ac.file.INACTIVE) + ' ' + t('inactive') + '</span>' +
        (ac.file.blank ? ' <span class="pill gold">' + fmt(ac.file.blank) + ' ' + t('blank or unreadable') + '</span>' : '') +
        ' &middot; <b>' + t('In the app now') + ':</b> ' + fmt(ac.appActive) + ' ' + t('active') + ', ' +
        fmt(ac.appInactive) + ' ' + t('inactive') + '.';
      if (ac.cleared) s += ' ' + fmt(ac.cleared) + ' ' + t('agents not in this file no longer carry last month\'s status.');
      if (ac.fileRows > ac.fileAgents) s += ' ' + fmt(ac.fileRows - ac.fileAgents) + ' ' + t('rows repeat an account already in the file - counted once.');
      if (ac.unread && ac.unread.length) s += ' ' + t('Status values not understood') + ': <b>' + ac.unread.map(esc).join(', ') + '</b>.';
      if (ac.appActive !== ac.file.ACTIVE || ac.appInactive !== ac.file.INACTIVE) {
        s += ' ' + t('Any difference left is agents created this month, woken by a BDO this month, or already read by a performance file this month.');
      }
      s += '</div>';
    }
    if (d.scoring && d.baselineUsed === 'file-columns') {
      s += '<div class="note" style="margin-top:6px">' +
        t('Woken and lost are read from this file\'s last-month and this-month activeness columns, as the bank counts them.') + '</div>';
    } else if (d.scoring && d.baselineUsed === 'file-column') {
      s += '<div class="note" style="margin-top:6px"><span class="pill gold">' +
        t('No base file for this month yet') + '</span> ' +
        t('so waking was judged from the previous-activeness column inside this file. Upload the monthly database baseline, then re-upload this file, to score wakes against the real starting point of the month.') + '</div>';
    } else if (d.scoring && d.baselineAgents) {
      s += '<div class="note" style="margin-top:6px">' + t('Waking measured against the base file') +
        ' (' + fmt(d.baselineAgents) + ' ' + t('agents in the baseline') + ').</div>';
    }
    return s;
  }

  /* ---------------- targets (typed) + per-BDO targets & weights ---------------- */
  /* base defaults to 0: growing the round is an intention the OM opts into,
   * and a weight that appeared by itself would silently take 10% off every
   * other KPI the first time this screen was opened. */
  var DEFAULT_W = { serving: 30, float: 20, visits: 20, apk: 15, activeness: 15, base: 0, accel: 0 };
  /* CAREFUL: `t` is the global translator. Never name a local that, here or in
   * any callback below - shadowing it turns every t('...') in this function
   * into "t is not a function" and blanks the whole page. */
  function bdoTargetsPanel(bt) {
    var m = bt.month;
    var byBdo = {};
    (bt.targets || []).forEach(function (row) { byBdo[row.bdo] = row; });
    var sel = state._btBdo && bt.bdos.some(function (b) { return b.username === state._btBdo; }) ? state._btBdo : (bt.bdos[0] ? bt.bdos[0].username : '');
    state._btBdo = sel;
    var cur = byBdo[sel] || {};
    var opts = bt.bdos.map(function (b) {
      return '<option value="' + esc(b.username) + '"' + (b.username === sel ? ' selected' : '') + '>' + esc(b.name) + (byBdo[b.username] ? ' ✓' : '') + '</option>';
    }).join('');
    /* Where the selected officer ENDED last month. Growth is counted up from
     * here, so the OM has to see it while he is typing the ceiling - a target
     * of 350 means nothing until you know whether he is standing on 279 or on
     * 40. Blank keeps it automatic. */
    var floor = (bt.baseFloor && bt.baseFloor[sel] != null) ? bt.baseFloor[sel] : 0;
    var startVal = cur.base_start != null && Number(cur.base_start) > 0 ? cur.base_start : '';
    /* ONCE THE BASE FILE HAS FIXED THE MONTH, the agent-count targets are his
     * branch list at that moment and are not typed - the OM sets the weights */
    var fixedAt = bt.fixed;
    var AUTO_HINT = { serving: 'every agent in his branches at the start of the month',
                      visits: 'every agent in his branches at the start of the month',
                      activeness: 'agents the base file had INACTIVE - to wake',
                      apk: 'agents not on the required APK version',
                      accel: 'agents the base file gave a Withdraw Target' };
    var rows = TARGET_DEFS.map(function (td) {
      var col = td.key;
      var tv = cur[col + '_target'], wv = cur[col + '_w'];
      var extra = '', hint = td.hint;
      var auto = !!fixedAt && (bt.autoCols || []).indexOf(col) >= 0;
      if (auto) hint = t('From the base file') + ': ' + t(AUTO_HINT[col] || td.hint);
      if (col === 'base') {
        var effective = startVal === '' ? floor : Number(startVal);
        var need = (tv != null && Number(tv) > effective) ? (Number(tv) - effective) : 0;
        extra = '<div class="field"><label>Counts from</label>' +
          '<input id="bt_base_start" type="number" min="0" style="width:120px" value="' + esc(startVal) + '" placeholder="' + floor + '"></div>';
        hint = 'he ended on ' + floor + ' - only agents beyond that count' +
          (need > 0 ? ' (needs ' + need + ' more)' : '');
      }
      return '<div class="tg-row tg-form"><span class="tg-ic">' + svg(td.icon) + '</span>' +
        '<span class="tg-name">' + esc(td.label) + '</span>' +
        '<div class="field"><label>Target</label><input id="bt_' + col + '" type="number" min="0" style="width:130px' +
          (auto ? ';opacity:.75' : '') + '" value="' + (tv != null ? esc(tv) : '') + '" placeholder="0"' +
          (auto ? ' readonly title="' + esc(t('Fixed from the base file - set the weight')) + '"' : '') + '></div>' +
        extra +
        '<div class="field tg-wf"><label>Weight %</label><input id="btw_' + col + '" type="number" min="0" max="100" style="width:90px" class="bt-w" value="' + (wv != null ? esc(wv) : DEFAULT_W[col]) + '"></div>' +
        '<span class="note" style="flex:1">' + esc(hint) + '</span></div>';
    }).join('');
    return '<div class="panel"><h2>' + svg('users') + 'BDO Targets &amp; KPI Weights &mdash; ' + esc(m) + '</h2>' +
      (fixedAt
        ? '<p class="note"><span class="pill ok">' + t('Targets fixed from the base file') + ' &middot; ' + esc(fixedAt.at || '') + '</span> ' +
          t('Serving, visits, activeness, APK and acceleration are counted off each BDO\'s branch list when the base file was uploaded, and stay the same all month. Set how much each KPI weighs; float and base growth are still typed.') + '</p>'
        : '<p class="note">' + t('Upload this month\'s base (fixed) file and each BDO\'s targets are set from his branch list automatically - then you only set the weights.') + '</p>') +
      '<p class="note">Set each BDO\'s monthly target per KPI and how much each KPI weighs in his score. Weights must total <b>100%</b>. Score flags: <span class="pill bad">below 50%</span> <span class="pill gold">50-79%</span> <span class="pill ok">80%+ excellent</span></p>' +
      '<div class="row" style="margin:10px 0 4px"><div class="field"><label>BDO</label><select id="btBdo">' + opts + '</select></div>' +
      '<div class="spacer"></div><span class="note">Weights total: <b id="btSum">?</b>%</span>' +
      (can('targets', 'e') ? '<button class="btn" data-action="btSave">Save BDO targets</button>' : '') + '</div>' +
      /* Start-of-month shortcut: write these numbers to EVERY BDO in one go,
       * then tailor the exceptions individually. Typing the same five figures
       * officer by officer was the slowest job of the month. */
      (can('targets', 'e')
        ? '<div class="row" style="margin:0 0 10px;align-items:center">' +
          '<button class="ghost" data-action="btSaveAll">' + svg('users') + ' ' + t('Apply these to ALL BDOs') + '</button>' +
          '<button class="ghost" data-action="btSaveMissing">' + t('Only fill BDOs with no targets yet') + '</button>' +
          '<span class="note">' + t('Set everyone in one entry, then adjust the exceptions above.') + '</span></div>'
        : '') +
      rows + '</div>';
  }
  /* OM: download BDO performance for any date range with hand-picked KPIs. */
  function rangeReportPanel() {
    var kpiBoxes = [
      ['served', 'Served'], ['float', 'Float'], ['visits', 'Visits'], ['apk', 'APK'], ['activeness', 'Activeness'],
      ['reports', 'Daily reports (sent/missed)']
    ].map(function (k) {
      return '<label class="kchip todo" style="cursor:pointer"><input type="checkbox" class="rrKpi" value="' + k[0] + '" checked style="accent-color:var(--fire2);margin-right:5px">' + k[1] + '</label>';
    }).join(' ');
    return '<div class="panel"><h2>' + svg('chart') + 'Download BDO Report (Excel)</h2>' +
      '<p class="note">Pick a date range and the KPIs you want - one row per BDO. Served/Visits/Activeness count his dated agent marks; Float and APK come from dated daily reports (APK uses the same max-of-marks-or-typed rule as the monthly score). The reports option adds days he SENT a daily report, days he MISSED (per his working days) and how many were late.</p>' +
      '<div class="row">' +
      '<div class="field"><label>From</label><input id="rrFrom" type="date" value="' + isoDaysAgo(30) + '" max="' + isoToday() + '"></div>' +
      '<div class="field"><label>To</label><input id="rrTo" type="date" value="' + isoToday() + '" max="' + isoToday() + '"></div>' +
      '</div><div class="row" style="margin-top:8px">' + kpiBoxes + '</div>' +
      '<div class="row" style="margin-top:10px"><button class="btn" data-action="rrDownload">' + svg('download') + ' Download Excel</button>' +
      '<button class="ghost" data-action="pipeDownload">' + svg('download') + ' Recruitment pipeline (by stages)</button>' +
      '<button class="ghost" data-action="wrDownload">' + svg('download') + ' Won\'t-return list</button></div></div>';
  }
  /* OM: every recruit with his stage + dates - the "report by stages". */
  function pipeDownload() {
    api('recruit_pipe_list').then(function (d) {
      if (!d.rows.length) { toast('No recruits in the pipeline yet', 'warn'); return; }
      var stages = ['', 'Form submitted', 'Audit passed', 'Approved', 'Paid + POS', 'Agent created'];
      var rows = d.rows.map(function (r) {
        return { 'BDO': r.bdo, 'Agent name': r.name, 'Branch': r.branch, 'Bank champion': r.champion,
                 'Phone': r.phone, 'Stage': stages[Number(r.stage)] || r.stage,
                 'Form submitted': (r.submitted_at || '').slice(0, 16), 'Audit passed': (r.audit_at || '').slice(0, 16),
                 'Approved': (r.approved_at || '').slice(0, 16), 'Paid + POS': (r.paid_at || '').slice(0, 16),
                 'Agent created': (r.done_at || '').slice(0, 16), 'Acc': r.acc, 'Location': r.location };
      });
      xlOne('Recruitment pipeline', rows, 'recruitment_pipeline_' + new Date().toISOString().slice(0, 10),
            { title: 'RECRUITMENT PIPELINE' });
      toast(d.rows.length + ' recruits exported', 'ok');
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  /* OM: agents who CONFIRMED they will not return - the deletion discussion list. */
  function wrDownload() {
    api('wont_return_list').then(function (d) {
      if (!d.rows.length) { toast('No agents marked won\'t-return yet', 'warn'); return; }
      var rows = d.rows.map(function (r) {
        return { 'Acc': r.acc, 'Agent name': r.name, 'Phone': r.phone, 'Branch': r.branch,
                 'Location': r.physical_location, 'Status now': r.act_current, 'Last month': r.act_prev,
                 'Confirmed by (BDO)': r.bdo, 'Note': r.note, 'Marked on': (r.at || '').slice(0, 16) };
      });
      xlOne('Wont return', rows, 'wont_return_list_' + new Date().toISOString().slice(0, 10),
            { title: 'AGENTS REPORTED AS NOT COMING BACK' });
      toast(d.rows.length + ' agents exported', 'ok');
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  /*
   * The spreadsheet library now arrives in its own time (index.html), and on a
   * network that cannot reach cdnjs it never arrives at all. That is survivable
   * - the app does not need it - but a button that throws into an empty console
   * is not. Say what happened, in the words of the person pressing it.
   */
  function xlsxReady() {
    if (window.XLSX) return true;
    toast(t('The spreadsheet tool has not loaded yet. Wait a moment and try again - if it keeps happening, this connection cannot reach it.'), 'warn');
    return false;
  }
  function rrDownload() {
    var kpis = Array.prototype.slice.call(document.querySelectorAll('.rrKpi:checked')).map(function (c) { return c.value; });
    if (!kpis.length) { toast('Tick at least one KPI', 'warn'); return; }
    var from = elById('rrFrom').value, to = elById('rrTo').value;
    if (!from || !to) { toast('Pick both dates', 'warn'); return; }
    api('bdo_range_report', { qs: '&from=' + from + '&to=' + to + '&kpis=' + kpis.join(',') }).then(function (d) {
      if (!d.rows.length) { toast('No BDOs found', 'warn'); return; }
      var head = { bdo: 'BDO', name: 'Name', served: 'Served', float: 'Float', visits: 'Visits', apk: 'APK', activeness: 'Activeness',
                   reported: 'Reports sent', missed: 'Reports missed', late: 'Late reports' };
      var rows = d.rows.map(function (r) {
        var o = {};
        Object.keys(r).forEach(function (k) { o[head[k] || k] = r[k]; });
        return o;
      });
      xlOne('BDO ' + d.from + ' to ' + d.to, rows, 'bdo_report_' + d.from + '_' + d.to,
            { title: 'BDO REPORT', sub: d.from + '  to  ' + d.to });
      toast(d.rows.length + ' BDOs exported', 'ok');
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  function btSave() {
    var body = { month: elById('tgMonth') ? elById('tgMonth').value : (state.month || state.openMonth), bdo: elById('btBdo').value };
    TARGET_DEFS.forEach(function (td) { body[td.key] = elById('bt_' + td.key).value; body[td.key + '_w'] = elById('btw_' + td.key).value; });
    /* blank = 'where he ended', which the server works out for itself */
    var bs = elById('bt_base_start');
    if (bs) body.base_start = bs.value;
    api('bdo_targets_save', { body: body })
      .then(function () { toast('Targets & weights saved for ' + body.bdo, 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /* Write the typed targets to EVERY active BDO. Overwriting other people's
   * numbers is not something to do by accident, so it confirms first and says
   * exactly how many officers it will touch. */
  function btSaveAll(onlyMissing) {
    var body = { month: elById('tgMonth') ? elById('tgMonth').value : (state.month || state.openMonth) };
    TARGET_DEFS.forEach(function (td) { body[td.key] = elById('bt_' + td.key).value; body[td.key + '_w'] = elById('btw_' + td.key).value; });
    if (onlyMissing) body.onlyMissing = '1';
    var ask = onlyMissing
      ? t('Give these targets to every BDO who has none set for') + ' ' + body.month + '?'
      : t('Overwrite the targets of EVERY BDO for') + ' ' + body.month + '? ' + t('Individual changes made so far will be replaced.');
    if (!window.confirm(ask)) return;
    api('bdo_targets_save_all', { body: body })
      .then(function (d) {
        toast(d.set + ' ' + t('BDOs set') + (d.kept ? ' - ' + d.kept + ' ' + t('left untouched') : ''), 'ok');
        renderTab();
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function btUpdateSum() {
    var s = 0;
    TARGET_DEFS.forEach(function (td) { var el = elById('btw_' + td.key); if (el) s += Number(el.value) || 0; });
    var el = elById('btSum');
    if (el) { el.textContent = s; el.style.color = s === 100 ? 'var(--ok)' : 'var(--bad)'; }
  }
  /* Office targets are typed per MONTH x SA STATION. Station "" is the
   * all-stations roll-up; picking ARUSHA edits Arusha's own numbers, which is
   * what Target Attainment reads when the dashboard is scoped to Arusha.
   * CAREFUL: never name a local variable `t` in here - `t` is the translator. */







  /* ===================== FUEL & PERFORMANCE =====================
   *
   * The OM's own screen for the two things he pays on: the week (fuel) and
   * the month (the weighted score). Weekly targets used to be set from the
   * bottom of Monthly Targets, panels away from anything to do with fuel;
   * they live here now, next to the result they produce.
   */
  function viewFuel(v) {
    var m0 = state._fuelMonth || state.month || state.openMonth || curMonth();
    v.innerHTML =
      '<h1 class="page-title">' + t('Monthly Scores') + '</h1>' +
      '<p class="page-sub">' + t('The weighted score of every BDO, month by month.') + '</p>' +
      momxHtml() +
      '<div class="panel"><h2>' + svg('percent') + t('One month, KPI by KPI') + '</h2>' +
      '<div class="row" style="gap:8px;align-items:flex-end;margin-bottom:8px">' +
      '<div class="field"><label>' + t('Month') + '</label><input id="fuelMonth" type="month" value="' + esc(m0) + '"></div>' +
      '<button class="ghost" data-action="fuelMonthLoad">' + t('Load') + '</button></div>' +
      '<div id="fuelMonthBox"><div class="note">' + t('Loading') + '...</div></div></div>';
    momxLoad();
    fuelMonthLoad();
  }
  /*
   * EVERY OFFICER, EVERY MONTH, ON ONE SCREEN.
   *
   * The OM was reading this by loading one month, writing the numbers down,
   * and loading the next. Officers down, months across, and the average at
   * the end - which is the column he actually sorts on, so the grid arrives
   * sorted by it.
   *
   * Three downloads, because he asked for three different documents: the
   * whole grid as one sheet, one month in full with its KPI breakdown, or a
   * sheet per month for handing a single month to somebody.
   */
  function momxHtml() {
    var n = state._momxMonths || 12;
    var opts = [3, 6, 12, 24].map(function (x) {
      return '<option value="' + x + '"' + (x === n ? ' selected' : '') + '>' + x + ' ' + t('months') + '</option>';
    }).join('');
    return '<div class="panel"><h2>' + svg('percent') + t('All BDO monthly weights') + '</h2>' +
      '<p class="note">' + t('The weighted score every officer achieved, month by month. Flagged claims are not counted in it.') + '</p>' +
      '<div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap;margin-bottom:8px">' +
      '<div class="field"><label>' + t('Show') + '</label><select id="momxN" data-change="momxN">' + opts + '</select></div>' +
      '<div class="spacer"></div>' +
      '</div><div id="momxBox"><div class="note">' + t('Loading') + '...</div></div></div>';
  }
  function momxLoad() {
    var box = elById('momxBox'); if (!box) return;
    box.innerHTML = '<div class="note">' + t('Loading') + '...</div>';
    api('bdo_month_matrix', { qs: '&months=' + (state._momxMonths || 12) }).then(function (d) {
      state._momx = d;
      box.innerHTML = momxBody(d);
    }).catch(function (e) { box.innerHTML = errBox(e); });
  }
  function momxCell(v) {
    if (v == null) return '<span class="note">-</span>';
    var cls = v < 50 ? 'bad' : (v >= 80 ? 'ok' : 'gold');
    return '<span class="pill ' + cls + '">' + v + '%</span>';
  }
  function momxBody(d) {
    var months = d.months || [];
    if (!months.length) return '<p class="note">' + t('No months yet.') + '</p>';
    var head = '<tr><th>' + t('BDO') + '</th>' +
      months.map(function (m) { return '<th>' + esc(m.month) + '</th>'; }).join('') +
      '<th>' + t('Average') + '</th></tr>';
    var rows = (d.rows || []).map(function (r) {
      return '<tr><td class="c-name">' + esc(r.name) + '<div class="note">' + esc(r.bdo) +
        (r.specialty === 'activeness' ? ' &middot; ' + t('activeness only') : '') + '</div></td>' +
        months.map(function (m) { return '<td>' + momxCell(r.scores ? r.scores[m.month] : null) + '</td>'; }).join('') +
        '<td><b>' + (r.avg == null ? '-' : r.avg + '%') + '</b></td></tr>';
    }).join('') || '<tr><td colspan="' + (months.length + 2) + '" class="note">' + t('No BDOs found.') + '</td></tr>';
    return '<div class="tablewrap"><table><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
  }
  /* rows shaped for a sheet: the officer, then one column per month */
  function momxSheet(d) {
    var months = d.months || [];
    return (d.rows || []).map(function (r) {
      var o = { 'BDO': r.name, 'Username': r.bdo };
      months.forEach(function (m) {
        var v = r.scores ? r.scores[m.month] : null;
        o[m.month] = v == null ? '' : v;
      });
      o[t('Average')] = r.avg == null ? '' : r.avg;
      o[t('Months scored')] = r.months || 0;
      return o;
    });
  }
  function momxAll() {
    var d = state._momx;
    if (!d || !(d.rows || []).length) { toast(t('Nothing to download yet'), 'warn'); return; }
    var span = (d.months[0] || {}).month + ' to ' + (d.months[d.months.length - 1] || {}).month;
    xlOne('All months', momxSheet(d), 'bdo_monthly_weights_all_' + (d.months[0] || {}).month + '_to_' +
          (d.months[d.months.length - 1] || {}).month,
          { title: 'EVERY OFFICER, MONTH BY MONTH', sub: span });
    toast(t('Downloaded'), 'ok');
  }
  /* one sheet per month - for handing a single month to one person without
   * cutting the workbook up by hand */
  function momxEach() {
    var d = state._momx;
    if (!d || !(d.months || []).length) { toast(t('Nothing to download yet'), 'warn'); return; }
    xlSave('bdo_monthly_weights_by_month', d.months.map(function (m) {
      return xlAuto(String(m.month), (d.rows || []).map(function (r) {
        var v = r.scores ? r.scores[m.month] : null;
        return { 'BDO': r.name, 'Username': r.bdo, 'Weighted score': v == null ? '' : v,
                 'Targets set': v == null ? 'NO' : 'YES' };
      }), { title: 'WEIGHTED SCORES \u2013 ' + m.month,
            cols: [{ h: 'Weighted score', fmt: '0.0' }],
            cellStyle: function (i, v) {
              return i === 3 ? { bold: true, color: v === 'NO' ? XLC.red : XLC.green } : null;
            } });
    }));
    toast(d.months.length + ' ' + t('months exported'), 'ok');
  }
  /* the month on the picker below, in full: every KPI, not only the total */
  function momxOne(month) {
    var m = month || state._fuelMonth || state.openMonth || curMonth();
    toast(t('Building the sheet...'), 'ok');
    api('bdo_performance', { qs: '&month=' + encodeURIComponent(m) }).then(function (d) {
      var rows = (d.rows || []).map(function (r) {
        var o = { 'BDO': r.name, 'Username': r.bdo,
                  'Weighted score': r.score == null ? '' : r.score,
                  'Targets set': r.hasTargets ? 'YES' : 'NO' };
        TARGET_DEFS.forEach(function (def) {
          var k = (r.kpis || {})[def.key];
          o[def.label] = k && k.pct != null ? k.pct : '';
          o[def.label + ' (done/target)'] = k ? (k.actual + ' / ' + k.target) : '';
        });
        return o;
      });
      if (!rows.length) { toast(t('No BDOs found.'), 'warn'); return; }
      xlOne(String(d.month), rows, 'bdo_monthly_weights_' + d.month,
            { title: 'THE OFFICE MONTHLY TARGETS, SCORED', sub: 'Month: ' + d.month,
              cols: [{ h: 'Weighted score', fmt: '0.0' }],
              cellStyle: function (i, v) {
                return i === 3 ? { bold: true, color: v === 'NO' ? XLC.red : XLC.green } : null;
              } });
      toast(t('Downloaded'), 'ok');
    }).catch(function (e) { toast(e.message, 'err'); });
  }

  function fuelMonthLoad() {
    var box = elById('fuelMonthBox'); if (!box) return;
    var inp = elById('fuelMonth');
    var m = inp && inp.value ? inp.value : (state.openMonth || curMonth());
    state._fuelMonth = m;
    box.innerHTML = '<div class="note">' + t('Loading') + '...</div>';
    api('bdo_performance', { qs: '&month=' + encodeURIComponent(m) }).then(function (d) {
      var rows = (d.rows || []).map(function (r) {
        var cls = r.score == null ? 'dim' : (r.score < 50 ? 'bad' : (r.score >= 80 ? 'ok' : 'gold'));
        return '<tr><td class="c-name">' + esc(r.name) + '<div class="note">' + esc(r.bdo) + '</div></td>' +
          '<td>' + (r.hasTargets
            ? '<span class="pill ' + cls + '">' + (r.score == null ? '-' : r.score + '%') + '</span>'
            : '<span class="note">' + t('no targets set') + '</span>') + '</td>' +
          '<td style="min-width:320px">' + (r.hasTargets ? perfBars(r.kpis || {}) : '') + '</td></tr>';
      }).join('') || '<tr><td colspan="3" class="note">' + t('No BDOs found.') + '</td></tr>';
      box.innerHTML = '<div class="tablewrap"><table><thead><tr><th>' + t('BDO') + '</th><th>' + t('Weighted score') + '</th><th>' + t('By KPI') + '</th></tr></thead><tbody>' +
        rows + '</tbody></table></div>';
    }).catch(function (e) { box.innerHTML = errBox(e); });
  }


  /*
   * THE FUEL ALARM.
   *
   * Fuel is the part of the week an officer feels in his pocket, and finding
   * out on Monday that he earned half is a report, not a warning. So it sits
   * above every screen he opens, says what he is entitled to as of today, and
   * says how many points stand between him and the next tank. Red for
   * nothing, amber for half, green only when he has earned the lot.
   */

  function viewTargets(v) {
    var m0 = state.month || state.openMonth || curMonth();
    /* no bdo_performance call any more - that table moved to the BDOs window */
    Promise.all([api('targets_get'), api('bdo_targets_get', { qs: '&month=' + m0 }),
                 api('kpi_config_get', { qs: '&month=' + m0 })]).then(function (rr) {
      var list = (rr[0] && rr[0].rows) || [], bt = rr[1], kcfg = rr[2];
      /* keep any unsaved custom rows the OM has just added */
      if (state._kpiCfg && state._kpiCfg.month === kcfg.month && state._kpiCfg._touched) kcfg.custom = state._kpiCfg.custom;
      state._kpiCfg = kcfg;
      var stations = (rr[0] && rr[0].stations) || [];
      var home = (rr[0] && rr[0].homeStation) || 'ARUSHA';
      var m = m0;
      /* default to the home station - that is the region actually being worked */
      var st = state.tgStation;
      if (st === undefined) st = stations.indexOf(home) >= 0 ? home : '';
      state.tgStation = st;

      var cur = {};
      list.forEach(function (row) { if (row.month === m && row.station === st) cur = row; });

      var fields = OFFICE_DEFS.map(function (def) {
        var val = cur[def.key + '_target'];
        var wv = cur[def.key + '_w'];
        return '<div class="tg-row tg-form"><span class="tg-ic">' + svg(def.icon) + '</span>' +
          '<span class="tg-name">' + esc(def.label) + '</span>' +
          '<div class="field"><label>Target</label><input id="tg_' + def.key + '" type="number" min="0" style="width:150px" value="' + (val != null ? esc(val) : '') + '" placeholder="0"></div>' +
          '<div class="field tg-wf"><label>Weight %</label><input id="tgw_' + def.key + '" type="number" min="0" max="100" style="width:90px" class="tg-w" value="' + (wv != null && Number(wv) > 0 ? esc(wv) : '') + '" placeholder="0"></div>' +
          '<span class="note" style="flex:1">' + esc(def.hint) + '</span></div>';
      }).join('');

      var stOpts = '<option value="">' + t('All stations') + '</option>' +
        stations.map(function (s) { return '<option value="' + esc(s) + '"' + (s === st ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('');

      var hist = list.map(function (r) {
        return '<tr><td>' + esc(r.month) + '</td><td>' + (r.station ? '<span class="pill fire">' + esc(r.station) + '</span>' : '<span class="pill dim">' + t('All stations') + '</span>') + '</td>' +
          '<td>' + fmt(r.serving_target) + '</td><td>' + fmt(r.float_target) + '</td><td>' + fmt(r.visits_target) + '</td>' +
          '<td>' + fmt(r.apk_target) + '</td><td>' + fmt(r.activeness_target) + '</td><td>' + fmt(r.accel_target || 0) + '</td></tr>';
      }).join('') || '<tr><td colspan="8">' + emptyState('target', 'No targets yet', 'Type this month\'s targets above and save.') + '</td></tr>';

      v.innerHTML =
        '<h1 class="page-title">Monthly Targets</h1><p class="page-sub">Type the office targets for the month &mdash; they drive the dashboard and the commission achievement.</p>' +
        '<div class="panel"><h2>' + svg('target') + 'Set Office Targets &amp; KPI Weights</h2>' +
        '<p class="note">Targets belong to one <b>SA Station</b>: pick the region, then type its numbers. The dashboard reads exactly these when it is scoped to that station. Weights must total <b>100</b> - or leave all empty for a plain average.</p>' +
        '<div class="row" style="margin-bottom:8px"><div class="field"><label>Month</label><input id="tgMonth" type="month" value="' + esc(m) + '"></div>' +
        '<div class="field"><label>SA Station</label><select id="tgStation" data-change="tgStationPick">' + stOpts + '</select></div>' +
        '<button class="ghost" data-action="tgLoad">Load</button><div class="spacer"></div>' +
        '<span class="note">Weights total: <b id="tgSum">0</b>%</span>' +
        (can('targets', 'e') ? '<button class="btn" data-action="tgSave">Save targets</button>' : '<span class="note">View only.</span>') + '</div>' +
        '<p class="note">' + (st ? t('Editing') + ' <b>' + esc(st) + '</b>' : t('Editing the all-stations roll-up')) +
        (cur.month ? '' : ' &middot; <span class="pill dim">' + t('nothing saved here yet') + '</span>') + '</p>' +
        fields + '</div>' +
        kpiSetupPanel(kcfg) +
        bdoTargetsPanel(bt) +
        '<div class="panel"><h2>' + svg('cal') + 'Saved Office Targets</h2><div class="tablewrap"><table><thead><tr><th>Month</th><th>SA Station</th><th>Serving</th><th>Float</th><th>Visits</th><th>APK</th><th>Activeness</th><th>Acceleration</th></tr></thead><tbody>' + hist + '</tbody></table></div></div>';
      btUpdateSum();
      tgUpdateSum();
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  function tgSave() {
    var body = { month: elById('tgMonth').value, station: elById('tgStation') ? elById('tgStation').value : '' };
    OFFICE_DEFS.forEach(function (def) {
      body[def.key] = elById('tg_' + def.key).value;
      body[def.key + '_w'] = elById('tgw_' + def.key).value;
    });
    api('targets_save', { body: body })
      .then(function () {
        toast(t('Targets saved for') + ' ' + body.month + (body.station ? ' - ' + body.station : ''), 'ok');
        state.month = body.month; state.tgStation = body.station; renderTab();
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function tgUpdateSum() {
    var s = 0;
    OFFICE_DEFS.forEach(function (td) { var el = elById('tgw_' + td.key); if (el) s += Number(el.value) || 0; });
    var el = elById('tgSum');
    if (el) { el.textContent = s; el.style.color = (s === 100 || s === 0) ? 'var(--ok)' : 'var(--bad)'; }
  }

  /* ---------------- commission & months ---------------- */
  function viewCommission(v) {
    api('months').then(function (ms) {
      state.openMonth = ms.open;
      state.months = ms.months;
      var sel = state._commMonth || ms.open;
      state._commMonth = sel;
      var qs = '&month=' + sel + (state._commStation ? '&station=' + encodeURIComponent(state._commStation) : '');
      return api('commission_get', { qs: qs }).then(function (d) {
        state._commStation = d.station || '';
        var strip = ms.months.map(function (m) {
          return '<button class="mo ' + m.status + (m.month === sel ? ' sel' : '') + '" data-action="commMonth" data-m="' + m.month + '">' + m.month + '<span class="st">' + m.status + '</span></button>';
        }).join('');
        /* Every station on file for this month, plus the one being viewed even
         * if nothing has been uploaded for it yet. */
        var stns = (d.stations || []).slice();
        if (d.station && stns.indexOf(d.station) < 0) stns.unshift(d.station);
        var stationBar = stns.length > 1
          ? '<div class="role-chips" style="margin:6px 0 10px">' + stns.map(function (sn) {
              return '<button class="role-chip' + (sn === d.station ? ' active' : '') + '" data-action="commStation" data-s="' + esc(sn) + '">' + esc(sn) + '</button>';
            }).join('') + '</div>'
          : '';
        var canE = can('commission', 'e');
        var s = d.saved;
        var calcCards = s
          ? '<div class="grid cards" style="margin-top:14px">' +
            card('dollar', 'SA Commission (SERVED)', fmt(s.total), s.served_count + ' served rows') +
            card('dollar', 'Fixed Pool (30%)', fmt(s.fixed_pool)) +
            card('dollar', 'Variable Pool (70%)', fmt(s.variable_pool)) +
            card('percent', 'Achievement', Math.round(s.achievement) + '%', 'release ' + Math.round(s.release_pct * 100) + '%') +
            card('zap', 'Variable Paid', fmt(s.variable_paid)) +
            card('check', 'Final Commission', fmt(s.final_amount), 'saved') + '</div>'
          : '<div class="note" style="margin-top:12px">No calculation saved for ' + esc(sel) + ' yet.</div>';
        v.innerHTML =
          '<h1 class="page-title">Commission &amp; Months</h1>' +
          '<p class="page-sub">Upload the final commission Excel before closing a month. A new month can be open for BDOs while the previous waits for its final commission.</p>' +
          '<div class="panel"><h2>' + svg('cal') + 'Months</h2><div class="mo-strip">' + strip + '</div>' +
          (canE ? '<button class="ghost" data-action="monthOpen">Open next month (current becomes AWAITING)</button>' : '') + '</div>' +
          '<div class="panel"><h2>' + svg('dollar') + 'Final Commission &mdash; ' + esc(sel) + ' &middot; ' + esc(d.station || 'no station') + ' <span class="pill ' + (d.status === 'OPEN' ? 'gold' : d.status === 'AWAITING' ? 'fire' : 'dim') + '">' + esc(d.status || '?') + '</span></h2>' +
          stationBar +
          '<p class="note">Each SA station is settled on its own: its own served rows, its own pool, its own achievement.</p>' +
          '<p class="note">Uploaded rows: <b>' + fmt(d.uploadedRows) + '</b> (' + fmt(d.servedRows) + ' served) for <b>' + esc(d.station || '-') + '</b>. Suggested achievement from ' + esc(d.station || 'this station') + ' targets: <b>' + (d.suggestedAchievement == null ? 'set targets first' : d.suggestedAchievement + '%') + '</b></p>' +
          (canE && d.status !== 'CLOSED'
            ? '<div class="row" style="margin-top:8px">' +
              '<div class="field"><label>Commission Excel (.xlsx)</label><input id="commFile" type="file" accept=".xlsx,.xls,.csv"></div>' +
              '<button class="btn" data-action="commUpload">Upload file</button>' +
              '<button class="ghost" data-action="commDemo">Load demo</button>' +
              '<div class="spacer"></div>' +
              '<div class="field"><label>Achievement %</label><input id="commAch" type="number" min="0" max="150" style="width:110px" value="' + (s ? Math.round(s.achievement) : (d.suggestedAchievement == null ? '' : d.suggestedAchievement)) + '"></div>' +
              '<button class="btn" data-action="commCalc">Calculate &amp; Save</button></div>'
            : '') +
          calcCards +
          (canE && d.status !== 'CLOSED'
            ? '<div class="row" style="margin-top:16px;justify-content:flex-end"><button class="danger" data-action="monthClose" data-m="' + esc(sel) + '"' + (s ? '' : ' disabled title="Calculate & Save first"') + '>Close ' + esc(sel) + ' (carry served agents forward)</button></div>'
            : '') +
          '</div>';
      });
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  function commUpload() {
    readExcel(elById('commFile'), function (rows) {
      /* The station travels with the upload so a file WITHOUT an SA STATION
       * column lands on the station being viewed instead of nowhere. */
      api('commission_upload', { body: { month: state._commMonth, station: state._commStation || '', rows: rows } })
        .then(function (d) {
          toast('Commission file loaded: ' + fmt(d.rows) + ' rows (' + (d.stations || []).join(', ') + ')', 'ok');
          renderTab();
        })
        .catch(function (e) { toast(e.message, 'err'); });
    });
  }
  function commDemo() {
    var rows = [], stn = state._commStation || 'ARUSHA';
    for (var i = 1; i <= 10; i++) rows.push({ 'Agent Account': 'D' + i, 'SA Commission': 12500000, 'Served Status': i <= 8 ? 'SERVED' : 'NOT_SERVED', 'SA STATION': stn });
    api('commission_upload', { body: { month: state._commMonth, station: stn, rows: rows } })
      .then(function () { toast('Demo commission loaded for ' + stn + ' (8 x 12.5M served)', 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function commCalc() {
    api('commission_calc', { body: { month: state._commMonth, station: state._commStation || '', achievement: elById('commAch').value } })
      .then(function () { toast('Commission calculated & saved for ' + (state._commStation || 'station'), 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function commStation(el) { state._commStation = el.getAttribute('data-s') || ''; renderTab(); }
  function monthOpen() {
    openModal('<h2>Open next month?</h2><p class="note">BDOs will start serving in the new month. The current month becomes AWAITING until you upload its final commission and close it.</p>' +
      '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="ghost" data-action="closeModal">Cancel</button>' +
      '<button class="btn" data-action="monthOpenGo">Open next month</button></div>');
  }
  function monthOpenGo() {
    api('month_open', { body: {} })
      .then(function (d) { closeModal(); toast('Opened ' + d.opened + '; ' + d.awaiting + ' awaiting commission', 'ok'); state._commMonth = null; renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function monthClose(m) {
    openModal('<h2>Close ' + esc(m) + '?</h2><p class="note">The month locks and every agent served in it becomes a PRIORITY agent in the next month\'s base. This cannot be undone.</p>' +
      '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="ghost" data-action="closeModal">Cancel</button>' +
      '<button class="danger" data-action="monthCloseGo" data-m="' + esc(m) + '">Close month</button></div>');
  }
  function monthCloseGo(m) {
    api('month_close', { body: { month: m } })
      .then(function (d) { closeModal(); toast('Closed ' + d.closed + ' - ' + fmt(d.carried) + ' priority agents carried to ' + d.next, 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }

  /* ---------------- reports & ranks ---------------- */
  var DAY_NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function isoDow(dateStr) { var d = new Date(dateStr + 'T12:00:00'); var n = d.getDay(); return n === 0 ? 7 : n; }
  /* Who sent his daily report, who was late, who missed a working day. */
  /*
   * ONE definition, two readings of the same grid.
   *
   * There were TWO functions of this name - the officer's and the office's -
   * and being function declarations the second silently won for both call
   * sites, so a BDO opening his own Daily Report was told he was looking at
   * 'Daily reports - last 10 days' in management's words. `mine` decides.
   *
   * His own grid also carries the month's float: the 14-row table that used to
   * sit above it existed only to show those numbers and said everything else
   * the grid already says.
   */
  function reportDaysPanel(dr, m, mine) {
    var mx = reportDaysMatrix(dr, m, mine);
    var flo = 0;
    (dr.reports || []).forEach(function (r) { flo += Number(r.float) || 0; });
    return '<div class="panel"><h2>' + svg('cal') +
      (mine ? t('My report days') + ' - ' + esc(m || '')
            : t('Daily reports - last') + ' ' + mx.days + ' ' + t('days')) +
      (mine && flo ? ' <span class="pill gold">' + t('float this month') + ': ' + fmt(flo) + '</span>' : '') + '</h2>' +
      '<p class="note"><span class="pill ok">OK</span> ' + t('on time') + ' &middot; <span class="pill gold">LATE</span> ' +
      t('after midnight') + ' &middot; <span class="pill bad">MISS</span> ' + t('working day without a report') + '</p>' +
      '<div class="tablewrap"><table><thead><tr>' + mx.head + '</tr></thead><tbody>' + mx.body + '</tbody></table></div></div>';
  }
  /* Team leader: today's route plans - approve, reject, or assign one. */
  function routePlansPanel(rp, dr) {
    if (!rp) return '';
    var body = (rp.rows || []).map(function (r) {
      var pill = r.status === 'APPROVED' ? '<span class="pill ok">APPROVED</span>'
        : r.status === 'ASSIGNED' ? '<span class="pill fire">ASSIGNED' + (r.by_leader ? ' &middot; ' + esc(r.by_leader) : '') + '</span>'
        : r.status === 'REJECTED' ? '<span class="pill bad">REJECTED</span>'
        : '<span class="pill gold">PENDING</span>';
      var act = r.status === 'PENDING'
        ? '<button class="btn mini" data-action="routeOk" data-id="' + r.id + '">' + t('Approve') + '</button> ' +
          '<button class="danger mini" data-action="routeNo" data-id="' + r.id + '">' + t('Reject') + '</button>'
        : '';
      return '<tr><td class="note">' + esc(r.date) + '</td><td>' + esc(r.bdo) + '</td><td>' + esc(r.plan) + '</td>' +
        '<td>' + pill + '</td><td>' + act + '</td></tr>';
    }).join('') || '<tr><td colspan="5" class="note">' + t('No route plans yet.') + '</td></tr>';
    return '<div class="panel"><h2>' + svg('pin') + t('Daily route plans (EAT)') + '</h2>' +
      '<p class="note">' + t('BDOs submit before 10:00 EAT. Approve or reject; assign a route yourself when needed.') + '</p>' +
      '<div class="tablewrap"><table><thead><tr><th>' + t('Date') + '</th><th>BDO</th><th>' + t('Route') + '</th>' +
      '<th>' + t('Status') + '</th><th></th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="row" style="margin-top:10px"><div class="field"><label>' + t('Assign to') + '</label><select id="raBdo">' +
      ((dr && dr.bdos) || []).map(function (b) { return '<option value="' + esc(b.username) + '">' + esc(b.name) + '</option>'; }).join('') +
      '</select></div><div class="field" style="flex:1;min-width:200px"><label>' + t('Route for today') + '</label>' +
      '<input id="raPlan" maxlength="2000" placeholder="e.g. Kaloleni -> Sakina -> Njiro"></div>' +
      '<button class="btn" data-action="routeAssign">' + t('Assign route') + '</button></div></div>';
  }
  /* Float shortages. PENDING waits for the team leader; only APPROVED ones
   * reach top management (the server already filters per role). */
  function shortagesPanel(sh) {
    if (sh === null) return '';
    var canApprove = can('reports', 'e');
    var body = (sh || []).map(function (x) {
      var stPill = x.status === 'APPROVED'
        ? '<span class="pill ok">APPROVED' + (x.approved_by ? ' &middot; ' + esc(x.approved_by) : '') + '</span>'
        : '<span class="pill gold">PENDING</span>';
      var act = canApprove
        ? '<td>' + (x.status === 'PENDING' ? '<button class="btn mini" data-action="shortApprove" data-id="' + x.id + '">' + t('Approve') + '</button>' : '') + '</td>'
        : '';
      return '<tr><td>' + esc(x.bdo) + '</td><td>' + fmt(x.amount) + '</td><td>' + esc(x.reason) + '</td>' +
        '<td>' + esc(x.recover_by || '-') + '</td><td>' + stPill + '</td>' +
        '<td class="note">' + esc((x.at || '').slice(0, 16)) + '</td>' + act + '</tr>';
    }).join('') || '<tr><td colspan="7" class="note">' + t('No shortages reported.') + '</td></tr>';
    return '<div class="panel"><h2>' + svg('alert') + t('Float shortages') + '</h2>' +
      (canApprove ? '<p class="note">' + t('PENDING shortages wait for YOUR approval before top management sees them.') + '</p>' : '') +
      '<div class="tablewrap"><table><thead><tr><th>BDO</th><th>' + t('Amount') + '</th><th>' + t('Reason') + '</th>' +
      '<th>' + t('Recover by') + '</th><th>' + t('Status') + '</th><th>' + t('When') + '</th>' + (canApprove ? '<th></th>' : '') +
      '</tr></thead><tbody>' + body + '</tbody></table></div></div>';
  }
  /* recipient picker + the sender's own messages with edit/delete */
  function msgMgrLoad() {
    var sel = elById('msgTo'), box = elById('msgSent');
    if (!sel || !box) return;
    Promise.all([api('members_list'), api('messages_sent')]).then(function (rr) {
      var members = rr[0], sent = rr[1];
      sel.innerHTML = '<option value="">All members</option>' + members
        .filter(function (m) { return m.username !== state.user.username; })
        .map(function (m) { return '<option value="' + esc(m.username) + '">' + esc(m.name) + ' (' + esc(m.username) + ')</option>'; }).join('');
      box.innerHTML = sent.length
        ? '<div class="tablewrap"><table><thead><tr><th>To</th><th>Message</th><th>When</th><th></th></tr></thead><tbody>' +
          sent.map(function (m) {
            return '<tr><td>' + (m.to_user ? esc(m.to_user) : '<span class="pill dim">everyone</span>') + '</td>' +
              '<td>' + esc(m.body) + '</td><td class="note">' + esc((m.at || '').slice(0, 16)) + '</td>' +
              '<td><button class="ghost mini" data-action="msgEdit" data-id="' + m.id + '" data-body="' + esc(m.body) + '">Edit</button> ' +
              '<button class="danger mini" data-action="msgDel" data-id="' + m.id + '">Delete</button></td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<div class="note">No messages sent yet.</div>';
    }).catch(function () { /* panel stays minimal */ });
  }
  function msgSend() {
    api('message_send', { body: { body: elById('msgBody').value, to: elById('msgTo') ? elById('msgTo').value : '' } })
      .then(function () { toast('Message sent', 'ok'); elById('msgBody').value = ''; msgMgrLoad(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /* danger zone: show a BDO's filled data with per-report deletes + erase buttons */
  /* Settings & Data: load ONE officer's filed work so it can be inspected
   * before anything is erased. Named apart from the Team screen's bdLoad. */
  function bdInspectLoad() {
    var bdo = elById('bdSel') ? elById('bdSel').value : '';
    var box = elById('bdBox');
    if (!bdo) { toast('Pick a BDO first', 'warn'); return; }
    api('bdo_data_summary', { qs: '&bdo=' + encodeURIComponent(bdo) }).then(function (d) {
      var c = d.counts;
      var reps = (d.reports || []).map(function (r) {
        return '<tr><td>' + esc(r.report_date) + '</td><td>' + fmt(r.float_served) + '</td><td>' + fmt(r.apk) + '</td>' +
          '<td class="note">' + esc(r.note || '') + '</td>' +
          '<td><button class="danger mini" data-action="bdDelReport" data-id="' + r.id + '">Delete</button></td></tr>';
      }).join('') || '<tr><td colspan="5" class="note">No typed reports.</td></tr>';
      box.innerHTML =
        '<div class="row" style="margin-bottom:10px">' +
        '<span class="pill fire">' + c.marksMonth + ' marks this month (' + c.marksAll + ' all-time)</span>' +
        '<span class="pill gold">' + c.reportsMonth + ' reports this month (' + c.reportsAll + ' all-time)</span>' +
        '<span class="pill dim">' + c.wontReturn + ' won\'t-return &middot; ' + c.recruits + ' forms &middot; ' + c.shortages + ' shortages</span></div>' +
        '<div class="tablewrap"><table><thead><tr><th>Date</th><th>Float</th><th>APK</th><th>Note</th><th></th></tr></thead><tbody>' + reps + '</tbody></table></div>' +
        '<p class="note" style="margin-top:8px">Single agent marks: reverse them with the &times; on his chips in the agent list (you have no time limit).</p>' +
        '<div class="row" style="margin-top:10px">' +
        '<button class="danger" data-action="bdErase" data-bdo="' + esc(d.bdo) + '" data-scope="month">Erase THIS MONTH (' + esc(d.month) + ')</button>' +
        '<button class="danger" data-action="bdErase" data-bdo="' + esc(d.bdo) + '" data-scope="all">Erase EVERYTHING</button></div>';
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  function wdSave() {
    var per = {}, glob = '';
    Array.prototype.forEach.call(document.querySelectorAll('.wdRow'), function (r) {
      var days = Array.prototype.slice.call(r.querySelectorAll('.wdD:checked'))
        .map(function (c) { return c.value; }).join(',');
      var who = r.getAttribute('data-bdo');
      if (!who) { glob = days; return; }
      /* An officer who works the office week keeps NO override, so next time the
       * office week changes he changes with it. Only a genuine difference is
       * written, and going back to the office week clears it again. */
      per[who] = (days === glob) ? '' : days;
    });
    if (!glob) { toast(t('Pick at least one working day for the office'), 'warn'); return; }
    api('working_days_save', { body: { global: glob, perBdo: per } })
      .then(function () { toast('Working days saved', 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }

  /* ---------------- Field Tasks (BDO): agents to CLAIM ----------------
   * Everything here is work he can take over. None of it is his base yet, so
   * it stays out of My Agent Base and out of his performance until he acts:
   *   1. partner-served agents - capture the location and adopt them
   *   2. inactive agents by SA station - wake them (receipt + location) */
  /* "When?" on a flag means the moment the BDO tapped the KPI in the field
   * (kpi_at), not the moment the upload raised the flag. Matched rows already
   * carry the tap time in .at. */
  function kpiWhen(r) { return String(r.kpi_at || r.at || '').slice(0, 16); }

  /* ---------------- REAL PERFORMANCE (OM): file + field, counted once --------
   * The plain dashboard answers "what did the office file say". This one
   * answers "what did we actually do" by adding the BDOs' live field work to
   * the file WITHOUT counting anything twice - the ledger's UNIQUE(month,
   * agent, kpi) key makes the two columns disjoint by construction, so their
   * sum is the honest combined figure rather than an estimate. */
  /* SECTION TWO OF THE DASHBOARD: the same month and the same station as the
   * section above it, counted the other way.
   *
   * These two are NOT one number and must never be blended into one. Section
   * one is the uploaded performance file - the auditable office result, the
   * figure the commission is settled on. Section two adds the field work the
   * file does not yet contain. Same page, because the OM was opening two tabs
   * to hold one thought; two labelled sections, because which number came from
   * where is the whole point of having both. */
  function combinedSection(d) {
    {
      state._combined = d;
      var KL = { served: 'Served', visit: 'Visit', apk: 'APK', active: 'Activeness' };

      /* A negative KPI gets an EMPTY red track, never a filled one - a negative
       * width is invalid CSS and the browser paints it full, which read as
       * "target smashed" when the truth was the opposite. */
      function bar(pct) {
        if (pct != null && pct < 0) return '<div class="bar neg"></div>';
        var p = Math.max(0, Math.min(100, pct == null ? 0 : pct));
        return '<div class="bar"><i style="display:block;height:100%;width:' + p + '%;background:var(--grad)"></i></div>';
      }
      /* label per office KPI column, taken from the same catalogue the Targets
       * screen uses so the two always read the same */
      var LBL = {};
      OFFICE_DEFS.forEach(function (def) { LBL[def.key] = def.label; });
      var kpiRows = (d.rows || []).map(function (r) {
        var neg = r.pct != null && r.pct < 0;
        return '<tr><td><b>' + esc(t(LBL[r.key] || r.key)) + '</b>' +
          /* activeness carries its own arithmetic - show it, so a negative
             month is explained rather than merely reported */
          (r.lost ? '<div class="note">' + fmt(r.file + r.live) + ' ' + t('waked') + ' &minus; ' +
                    fmt(r.lost) + ' ' + t('slept') + '</div>' : '') + '</td>' +
          '<td>' + (r.weight ? '<span class="pill gold">' + r.weight + '%</span>' : '<span class="note">-</span>') + '</td>' +
          '<td>' + fmt(r.file) + '</td>' +
          '<td>' + (r.live ? '<span class="pill ok">+' + fmt(r.live) + '</span>' : '<span class="note">0</span>') +
            (r.lost ? ' <span class="pill bad">&minus;' + fmt(r.lost) + '</span>' : '') + '</td>' +
          '<td><b' + (r.total < 0 ? ' style="color:var(--bad)"' : '') + '>' + fmt(r.total) + '</b></td>' +
          '<td>' + (r.target ? fmt(r.target) : '<span class="note">-</span>') + '</td>' +
          '<td style="min-width:150px">' + bar(r.pct) +
            '<span class="note' + (neg ? ' tg-pct bad' : '') + '">' + (r.pct == null ? t('no target') : r.pct + '%') +
            (neg ? ' <span class="pill bad">' + t('GOING BACKWARDS') + '</span>' : '') +
            (!neg && r.filePct != null && r.pct != null && r.pct > r.filePct ? ' &middot; ' + t('file alone') + ' ' + r.filePct + '%' : '') +
            '</span></td></tr>';
      }).join('');

      var bdoRows = (d.byBdo || []).map(function (b) {
        return '<tr><td><b>' + esc(b.name) + '</b></td>' +
          '<td>' + fmt(b.served) + '</td><td>' + fmt(b.visit) + '</td><td>' + fmt(b.apk) + '</td><td>' + fmt(b.active) + '</td>' +
          '<td>' + fmt(b.file) + '</td>' +
          '<td>' + (b.live ? '<span class="pill ok">+' + fmt(b.live) + '</span>' : '<span class="note">0</span>') + '</td>' +
          '<td><b>' + fmt(b.total) + '</b></td></tr>';
      }).join('') || '<tr><td colspan="8" class="note">' + t('Nothing credited this month yet.') + '</td></tr>';

      var rt = d.recruitTotals || { pipeline: 0, became: 0, bank: 0, total: 0 };
      var recRows = (d.recruits || []).map(function (r) {
        return '<tr><td><b>' + esc(r.name) + '</b></td>' +
          '<td>' + fmt(r.pipeline) + '</td><td>' + fmt(r.became) + '</td>' +
          '<td>' + (r.bank ? '<span class="pill gold">' + fmt(r.bank) + '</span>' : '<span class="note">0</span>') + '</td>' +
          '<td><b>' + fmt(r.total) + '</b></td>' +
          '<td class="note">' + esc(r.note || '') + '</td></tr>';
      }).join('') || '<tr><td colspan="6" class="note">' + t('No recruitment recorded this month yet.') + '</td></tr>';

      var bdoOpts = (d.bdos || []).map(function (b) {
        return '<option value="' + esc(b.username) + '">' + esc(b.name) + '</option>';
      }).join('');

      return '<h2 class="sec-head">' + svg('percent') + ' ' + t('THE SAME MONTH - FILE PLUS FIELD') + '</h2>' +
        '<p class="page-sub">' + t('The uploaded file PLUS the work your BDOs did in the field, added together and counted once.') + '</p>' +

        '<div class="toolbar">' +
        '<span class="note">' + t('Same month and station as the section above.') + '</span>' +
        '</div>' +
        '<p class="page-sub">' + svg('check') + ' ' +
        t('No double counting: an agent can hold only ONE credit per KPI per month, so a KPI already in the file is never added again when a BDO also ticked it. "From field" is only the work the file does not contain.') +
        (d.targetsFrom === 'office-fallback' ? ' <span class="pill gold">' + t('using office-wide targets') + '</span>' : '') + '</p>' +

        /* THE HEADLINE: one weighted score for this station, built from the
         * combined figures, beside the file-only score the dashboard shows. */
        '<div class="grid cards" style="margin-bottom:16px">' +
        card('percent', (d.weighted ? t('Weighted achievement') : t('Achievement (plain average)')) +
             (d.station ? ' - ' + d.station : ''),
             d.achievement == null ? '-' : d.achievement + '%',
             d.weighted ? t('weights total') + ' ' + d.weightTotal + '%' : t('no weights set - set them in Monthly Targets')) +
        /* the file-only score is the headline card at the top of this same screen */
        card('zap', t('Difference'),
             (d.achievement == null || d.officeAchievement == null) ? '-'
               : (d.achievement >= d.officeAchievement ? '+' : '') + (d.achievement - d.officeAchievement) + '%',
             t('what counting the field work changes')) +
        '</div>' +

        '<div class="panel"><h2>' + svg('percent') + t('Combined against target') +
        (d.station ? ' <span class="pill fire">' + esc(d.station) + '</span>' : '') +
        (d.weighted ? ' <span class="pill gold">' + t('weighted') + '</span>' : '') + '</h2>' +
        '<p class="note">' + t('Every KPI that carries a weight, and how each one feeds the score above.') + ' ' +
        t('Activeness is a NET: agents waked minus agents that fell asleep this month. A negative month scores negative and pulls the weighted average down.') + '</p>' +
        '<div class="tablewrap"><table><thead><tr><th>KPI</th><th>' + t('Weight') + '</th><th>' + t('From file') + '</th><th>' + t('From field') + '</th>' +
        '<th>' + t('Combined') + '</th><th>' + t('Target') + '</th><th>' + t('Attainment') + '</th></tr></thead><tbody>' +
        kpiRows +
        '<tr><td><b>' + t('WEIGHTED AVERAGE') + '</b></td>' +
        '<td><b>' + (d.weightTotal || 0) + '%</b></td><td></td><td></td><td></td><td></td>' +
        '<td><b' + (d.achievement != null && d.achievement < 0 ? ' style="color:var(--bad)"' : '') + '>' +
        (d.achievement == null ? '-' : d.achievement + '%') + '</b></td></tr>' +
        '</tbody></table></div></div>' +

        /* HOW FAR THROUGH HIS OWN ROUND each BDO is. "He served 40" means
         * nothing alone: 40 of 45 is a month nearly finished, 40 of 400 is
         * barely started. */
        '<div class="panel"><h2>' + svg('check') + t('Base coverage - how much of his own round each BDO has served') + '</h2>' +
        '<p class="note">' + t('His round is the agents carried from last month plus anyone added to him this month. Served counts the ones he has actually done.') + '</p>' +
        '<div class="tablewrap"><table><thead><tr><th>BDO</th><th>' + t('His round') + '</th><th>' + t('Served') + '</th>' +
        '<th>' + t('Still to serve') + '</th><th>' + t('Covered') + '</th></tr></thead><tbody>' +
        ((d.coverage || []).map(function (c) {
          var p = c.pct == null ? 0 : c.pct;
          var cls = p >= 80 ? 'ok' : (p >= 50 ? 'gold' : 'bad');
          return '<tr><td><b>' + esc(c.name) + '</b></td>' +
            '<td>' + fmt(c.base) + '</td><td><b>' + fmt(c.served) + '</b></td>' +
            '<td>' + (c.left ? '<span class="pill ' + (c.left > c.served ? 'bad' : 'dim') + '">' + fmt(c.left) + '</span>' : '<span class="pill ok">0</span>') + '</td>' +
            '<td style="min-width:130px"><div class="cov"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>' +
            '<span class="pill ' + cls + '">' + (c.pct == null ? '-' : p + '%') + '</span></td></tr>';
        }).join('') || '<tr><td colspan="5" class="note">' + t('No BDO has a round for this month yet.') + '</td></tr>') +
        '</tbody></table></div></div>' +

        '<div class="panel"><h2>' + svg('users') + t('Per BDO - what each one really produced') + '</h2>' +
        '<div class="tablewrap"><table><thead><tr><th>BDO</th><th>Served</th><th>Visit</th><th>APK</th><th>Activeness</th>' +
        '<th>' + t('From file') + '</th><th>' + t('From field') + '</th><th>' + t('Combined') + '</th></tr></thead><tbody>' +
        bdoRows + '</tbody></table></div></div>' +

        '<div class="panel"><h2>' + svg('check') + t('Recruitment - the real monthly picture') + '</h2>' +
        '<p class="note">' + t('The app only sees the forms your BDOs opened in it. Type the files that reached the bank outside the app so the month reads true.') + '</p>' +
        '<div class="row" style="margin-bottom:10px">' +
        '<div class="field"><label>BDO</label><select id="brBdo">' + bdoOpts + '</select></div>' +
        '<div class="field"><label>' + t('Submitted to bank') + '</label><input id="brN" type="number" min="0" style="width:130px" placeholder="0"></div>' +
        '<div class="field" style="flex:1;min-width:170px"><label>' + t('Note') + ' (' + t('optional') + ')</label><input id="brNote" maxlength="255" placeholder="' + esc(t('e.g. 6 files handed over at the branch on the 12th')) + '"></div>' +
        '<button class="btn" data-action="brSave">' + t('Save') + '</button></div>' +
        '<div class="tablewrap"><table><thead><tr><th>BDO</th><th>' + t('Forms in app') + '</th><th>' + t('Became agents') + '</th>' +
        '<th>' + t('Submitted to bank') + '</th><th>' + t('Total') + '</th><th>' + t('Note') + '</th></tr></thead><tbody>' +
        recRows +
        '<tr><td><b>' + t('TOTAL') + '</b></td><td><b>' + fmt(rt.pipeline) + '</b></td><td><b>' + fmt(rt.became) + '</b></td>' +
        '<td><b>' + fmt(rt.bank) + '</b></td><td><b>' + fmt(rt.total) + '</b></td><td></td></tr>' +
        '</tbody></table></div></div>';
    }
  }
  function brSave() {
    api('bank_recruits_save', { body: {
      month: elById('dashMonth') ? elById('dashMonth').value : (state.month || state.openMonth), bdo: elById('brBdo').value,
      submitted: elById('brN').value, note: elById('brNote').value
    } }).then(function () { toast(t('Saved'), 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function cbDownload() {
    var d = state._combined;
    if (!d) { toast(t('Load a month first'), 'warn'); return; }
    var LBL = {};
    OFFICE_DEFS.forEach(function (def) { LBL[def.key] = def.label; });
    var when = 'Month: ' + (d.monthName || d.month || '') + (d.station ? '   Station: ' + d.station : '');
    var sheets = [];
    sheets.push(xlAuto('Combined', (d.rows || []).map(function (r) {
      return { 'KPI': LBL[r.key] || r.key, 'Weight %': r.weight, 'From file': r.file, 'From field': r.live,
               'Slept (subtracted)': r.lost || 0,
               'Combined': r.total, 'Target': r.target, 'Attainment %': r.pct == null ? '' : r.pct,
               'File alone %': r.filePct == null ? '' : r.filePct };
    }).concat([
      { 'KPI': 'WEIGHTED AVERAGE (file + field)', 'Weight %': d.weightTotal, 'From file': '', 'From field': '',
        'Slept (subtracted)': '', 'Combined': '', 'Target': '',
        'Attainment %': d.achievement == null ? '' : d.achievement, 'File alone %': '' },
      { 'KPI': 'OFFICE SCORE (what the dashboard shows)', 'Weight %': '', 'From file': '', 'From field': '',
        'Slept (subtracted)': '', 'Combined': '', 'Target': '',
        'Attainment %': d.officeAchievement == null ? '' : d.officeAchievement, 'File alone %': '' }
    ]), { title: 'WHAT THE FILE SAYS AND WHAT THE FIELD SAYS', sub: when,
          cellStyle: function (i, v, row) {
            return String(row[0]).indexOf('WEIGHTED AVERAGE') === 0 || String(row[0]).indexOf('OFFICE SCORE') === 0
              ? { bold: true, fill: XLC.sect } : null;
          } }));
    sheets.push(xlAuto('Per BDO', (d.byBdo || []).map(function (b) {
      return { 'BDO': b.name, 'Served': b.served, 'Visit': b.visit, 'APK': b.apk, 'Activeness': b.active,
               'From file': b.file, 'From field': b.live, 'Combined': b.total };
    }), { title: 'EACH OFFICER\'S TICKS, FILE AND FIELD', sub: when }));
    sheets.push(xlAuto('Base coverage', (d.coverage || []).map(function (c) {
      return { 'BDO': c.name, 'His round': c.base, 'Served': c.served,
               'Still to serve': c.left, 'Covered %': c.pct == null ? '' : c.pct };
    }), { title: 'HOW MUCH OF HIS ROUND HE HAS COVERED', sub: when,
          cols: [{ h: 'Covered %', fmt: '0.0' }] }));
    sheets.push(xlAuto('Recruitment', (d.recruits || []).map(function (r) {
      return { 'BDO': r.name, 'Forms in app': r.pipeline, 'Became agents': r.became,
               'Submitted to bank': r.bank, 'Total': r.total, 'Note': r.note };
    }), { title: 'NEW AGENTS BROUGHT IN', sub: when }));
    xlSave('real_performance_' + (d.month || '') + (d.station ? '_' + d.station : ''), sheets);
    toast(t('Downloaded'), 'ok');
  }

  /* ---------------- BDOs: the officer window (OM) ----------------
   *
   * Everything the OM used to hunt for across Real Performance, Reports and the
   * Upload tab, on one screen: who has how big a round, how much of it he has
   * covered, what he is scoring - and how many of the HIGH EARNERS in his round
   * are still untouched. Sorted by untouched earners, so the officer the OM
   * needs to speak to today is at the top.
   */
  function viewBdos(v) {
    var m = state._bdMonth || state.openMonth || curMonth();
    state._bdMonth = m;
    if (state._bdOpen) return bdoDetail(v, state._bdOpen, m);
    /* Reports & Ranks was this same screen seen from the other side: the
     * leaderboard, who sent his daily report, whose route needs approving,
     * who is short of float. All of it is about these officers, so all of it
     * is here, under the list of them. */
    var isMgmt = can('reports', 'e') || can('targets', 'v');
    Promise.all([
      api('bdos', { qs: '&month=' + m }),
      api('daily_reports_get', { qs: '&month=' + m }),
      api('bdo_rank_public'),
      isMgmt ? api('shortages_get', { qs: '&month=' + m }) : Promise.resolve(null),
      can('reports', 'e') ? api('route_plans_get') : Promise.resolve(null)
    ]).then(function (rr) {
      var d = rr[0], dr = rr[1], wrk = rr[2], sh = rr[3], rp = rr[4];
      state._bdos = d;
      state._bdDaily = dr;
      var rows = d.rows || [];
      var T = d.totals || {};

      var body = rows.map(function (r) {
        var cov = r.coverage == null ? 0 : r.coverage;
        var covCls = r.coverage == null ? '' : (cov < 50 ? ' red' : cov >= 80 ? ' green' : '');
        /* the untouched-earner cell is the point of the screen: red while there
         * is money left in his round, green only when there is none */
        var leftPill = !d.hasHighEarners
          ? '<span class="note">' + t('no list uploaded') + '</span>'
          : r.heLeft > 0
            ? '<span class="pill bad">' + fmt(r.heLeft) + ' ' + t('left') + '</span>' +
              bandsLeftHtml(r.bandsLeft)
            : (r.he > 0 ? '<span class="pill ok">' + t('all served') + '</span>'
                        : '<span class="note">' + t('none in his round') + '</span>');
        return '<tr class="clickrow" data-action="bdOpen" data-bdo="' + esc(r.bdo) + '">' +
          '<td><b>' + esc(r.name) + '</b>' +
            (r.specialty === 'activeness' ? ' <span class="pill gold">' + t('activeness') + '</span>' : '') +
            '<div class="note">' + esc(r.bdo) + '</div></td>' +
          '<td><b>' + fmt(r.base) + '</b></td>' +
          '<td><div class="row" style="align-items:center;gap:6px">' +
            '<div class="bar" style="flex:1;min-width:60px"><i class="' + covCls + '" style="width:' + Math.max(0, Math.min(100, cov)) + '%"></i></div>' +
            '<span class="tg-pct">' + (r.coverage == null ? '-' : cov + '%') + '</span></div>' +
            '<div class="note">' + fmt(r.served) + ' ' + t('served') + ' · ' + fmt(r.left) + ' ' + t('to go') + '</div></td>' +
          '<td>' + fmt(r.heServed) + ' / ' + fmt(r.he) + '</td>' +
          '<td>' + leftPill + '</td>' +
          '<td>' + (r.hasTargets ? flagPill(r.flag, r.score) : '<span class="pill dim">' + t('no targets') + '</span>') + '</td>' +
          '<td>' + (r.flags ? '<span class="pill bad">' + fmt(r.flags) + '</span>' : '<span class="note">-</span>') + '</td>' +
          '</tr>';
      }).join('') || '<tr><td colspan="7" class="note">' + t('No BDOs with a round this month.') + '</td></tr>';

      v.innerHTML =
        '<h1 class="page-title">' + t('BDOs') + '</h1>' +
        '<p class="page-sub">' + t('Every BDO\'s round, how far through it he is, and the high earners he has not reached yet. Tap a name to open him.') + '</p>' +
        '<div class="toolbar">' +
        '<div class="field"><label>' + t('Month') + '</label><input id="bdMonth" type="month" value="' + esc(m) + '"></div>' +
        '<button class="btn" data-action="bdLoad">' + t('Load') + '</button>' +
        '</div>' +
        '<div class="grid cards" style="margin-bottom:12px">' +
        card('users', t('Agents in all rounds'), fmt(T.base), fmt(T.served) + ' ' + t('served so far')) +
        card('flame', t('High earners in rounds'), fmt(T.he), fmt(T.heServed) + ' ' + t('served')) +
        card('alert', t('High earners not reached'), fmt(T.heLeft), t('across every BDO')) +
        card('alert', t('Flags standing'), fmt(T.flags), t('this month')) +
        '</div>' +
        '<div class="panel"><h2>' + svg('users') + t('BDOs') + ' &mdash; ' + esc(m) +
          (d.station ? ' · ' + esc(d.station) : '') + '</h2>' +
        '<p class="note">' + t('Ordered by high earners still untouched - the BDO at the top is the one to speak to today.') + '</p>' +
        '<div class="tablewrap"><table><thead><tr><th>' + t('BDO') + '</th><th>' + t('Base') + '</th>' +
        '<th>' + t('Covered') + '</th><th>' + t('High earners served') + '</th><th>' + t('Still untouched') + '</th>' +
        '<th>' + t('Score') + '</th><th>' + t('Flags') + '</th></tr></thead><tbody>' + body + '</tbody></table></div></div>' +
        '<div class="panel"><h2>' + svg('percent') + t('Top performing - weighted score') + '</h2>' +
        weightedBoard(wrk) + '</div>' +
        reportDaysPanel(dr, m) +
        routePlansPanel(rp, dr) +
        shortagesPanel(sh);
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  /* the untouched earners broken down by list, so "8 left" says WHICH 8 */
  function bandsLeftHtml(bl) {
    if (!bl) return '';
    var out = ['A', 'B', 'C', 'D', 'E'].filter(function (b) { return bl[b] > 0; })
      .map(function (b) { return b + ':' + bl[b]; }).join(' · ');
    return out ? '<div class="note">' + esc(out) + '</div>' : '';
  }

  /* One officer. High earners first - served on one side, still untouched on
   * the other - because that is the question the OM opens him to answer. */
  function bdoDetail(v, bdo, m) {
    api('bdo_detail', { qs: '&month=' + m + '&bdo=' + encodeURIComponent(bdo) }).then(function (d) {
      state._bdDetail = d;
      function heTable(list, served) {
        if (!list.length) {
          return '<div class="note">' + (served ? t('None of his high earners are served yet.')
                                                : t('Nothing left - every high earner in his round is served.')) + '</div>';
        }
        return '<div class="tablewrap"><table><thead><tr><th>' + t('List') + '</th><th>' + t('Agent') + '</th>' +
          '<th>' + t('Branch') + '</th><th>' + t('Location') + '</th>' +
          '<th>' + (served ? t('Served') : t('Status')) + '</th></tr></thead><tbody>' +
          list.map(function (a) {
            return '<tr><td>' + bandPill(a.band) + '</td>' +
              '<td class="c-name">' + esc(a.name) + '<div class="note">' + esc(a.acc) + '</div></td>' +
              '<td>' + esc(a.branch || '-') + '</td>' +
              '<td>' + esc(a.location || '-') + '</td>' +
              '<td>' + (served
                ? '<span class="pill ok">' + esc(a.servedAt || t('yes')) + '</span>' +
                  (a.servedBy && a.servedBy !== d.bdo ? '<div class="note">' + t('by') + ' ' + esc(a.servedBy) + '</div>' : '')
                : '<span class="pill bad">' + t('not served') + '</span>' +
                  (a.active === 'INACTIVE' ? ' <span class="pill dim">' + t('inactive') + '</span>' : '')) +
              '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
      var cov = d.baseCount > 0 ? Math.round(d.servedCount / d.baseCount * 100) : 0;
      var flagTotal = 0;
      Object.keys(d.flags || {}).forEach(function (k) { flagTotal += d.flags[k]; });

      var baseRows = (d.base || []).map(function (a) {
        return '<tr><td>' + bandPill(a.band) + '</td>' +
          '<td class="c-name">' + esc(a.name) + '<div class="note">' + esc(a.acc) + '</div></td>' +
          '<td>' + esc(a.branch || '-') + '</td>' +
          '<td>' + esc(a.location || '-') + '</td>' +
          '<td>' + (a.served ? '<span class="pill ok">' + t('served') + '</span>'
                             : '<span class="pill dim">' + t('not yet') + '</span>') + '</td></tr>';
      }).join('') || '<tr><td colspan="5" class="note">' + t('His round is empty this month.') + '</td></tr>';

      v.innerHTML =
        '<div class="row" style="margin-bottom:10px;flex-wrap:wrap;gap:8px">' +
        '<button class="ghost" data-action="bdBack">&larr; ' + t('All BDOs') + '</button>' +
        '</div>' +
        '<h1 class="page-title">' + esc(d.name) + '</h1>' +
        '<p class="page-sub">' + esc(d.month) + ' · ' + esc(d.bdo) +
          (d.specialty === 'activeness' ? ' · ' + t('activeness specialist') : '') + '</p>' +
        '<div class="grid cards" style="margin-bottom:12px">' +
        card('users', t('His round'), fmt(d.baseCount), fmt(d.servedCount) + ' ' + t('served') + ' · ' + cov + '%') +
        card('flame', t('High earners served'), fmt((d.heServed || []).length),
             t('of') + ' ' + fmt((d.heServed || []).length + (d.heLeft || []).length)) +
        card('alert', t('Still untouched'), fmt((d.heLeft || []).length), t('high earners')) +
        card('percent', t('Weighted score'), d.performance ? d.performance.score + '%' : '-',
             d.performance ? '' : t('no targets set')) +
        '</div>' +
        (d.performance
          ? '<div class="panel"><h2>' + svg('percent') + t('His score against target') + ' ' +
            flagPill(d.performance.flag, d.performance.score) + '</h2>' + perfBars(d.performance.kpis) + '</div>'
          : '') +
        /* untouched FIRST: it is the list he has to act on */
        '<div class="panel"><h2>' + svg('alert') + t('High earners NOT served') +
          ' <span class="pill bad">' + fmt((d.heLeft || []).length) + '</span>' +
          listBtn('notserved') + '</h2>' +
        '<p class="note">' + t('The money still sitting in his round. Biggest list first.') + '</p>' +
        heTable(d.heLeft || [], false) + '</div>' +
        '<div class="panel"><h2>' + svg('check') + t('High earners served') +
          ' <span class="pill ok">' + fmt((d.heServed || []).length) + '</span>' +
          listBtn('served') + '</h2>' +
        heTable(d.heServed || [], true) + '</div>' +
        '<div class="panel"><h2>' + svg('percent') + t('Month by month') + '</h2>' +
        '<p class="note">' + t('His weighted score in every month the office has run, and the average he has actually achieved. The direction matters more than any single month.') + '</p>' +
        '<div id="bdScoreHist"></div></div>' +
        (isManager() && d.rules ? officerRulesPanel(d) : '') +
        (flagTotal
          ? '<div class="panel"><h2>' + svg('alert') + t('Flags against him') +
            ' <span class="pill bad">' + fmt(flagTotal) + '</span></h2>' +
            '<p class="note">' + Object.keys(d.flags).map(function (k) { return k + ': ' + d.flags[k]; }).join(' · ') + '</p>' +
            '<button class="ghost mini" data-action="tab" data-tab="performance" data-sub="flags">' + t('Open the Flags panel') + '</button></div>'
          : '') +
        '<div class="panel"><h2>' + svg('users') + t('His whole round') +
          ' <span class="pill dim">' + fmt(d.baseCount) + '</span>' +
          listBtn('round') + '</h2>' +
        '<div class="tablewrap tall"><table><thead><tr><th>' + t('List') + '</th><th>' + t('Agent') + '</th>' +
        '<th>' + t('Branch') + '</th><th>' + t('Location') + '</th><th>' + t('Served') + '</th></tr></thead><tbody>' +
        baseRows + '</tbody></table></div></div>';
      scoreHistoryLoad('bdScoreHist', d.bdo);
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  /* ---------------- the month's KPI set-up ----------------
   *
   * The performance file changes shape. A column gets renamed, a KPI stops
   * being measured, a new one arrives - and each of those used to be a code
   * change. This is where the OM says what THIS month measures and where each
   * figure is read from, and proves the mapping against a real file before he
   * trusts a month to it.
   */
  function kpiSetupPanel(k) {
    if (!k) return '';
    var canE = can('targets', 'e');
    var modes = k.readModes || {};
    function modeSel(id, cur) {
      return '<select id="' + id + '"' + (canE ? '' : ' disabled') + '>' +
        Object.keys(modes).map(function (m) {
          return '<option value="' + m + '"' + (cur === m ? ' selected' : '') + '>' + esc(t(modes[m])) + '</option>';
        }).join('') + '</select>';
    }
    var rows = (k.kpis || []).map(function (d, i) {
      return '<tr' + (d.on ? '' : ' class="kpi-off"') + '>' +
        '<td><label class="kchip todo" style="cursor:pointer"><input type="checkbox" class="kcOn" data-i="' + i + '"' +
          (d.on ? ' checked' : '') + (canE ? '' : ' disabled') + ' style="accent-color:var(--fire2);margin-right:5px">' +
          esc(t(d.label)) + '</label>' +
          '<div class="note">' + esc(t(d.hint || '')) + '</div></td>' +
        '<td><input class="kcCols" data-i="' + i + '" value="' + esc(d.cols || '') + '"' + (canE ? '' : ' readonly') +
          ' placeholder="' + esc(t('Column name, or several separated by commas')) + '" style="min-width:230px"></td>' +
        '<td>' + modeSel('kcRead' + i, d.read) + '</td>' +
        '<td class="note" style="min-width:170px">' + esc(t('target & weight on the Targets panel above')) + '</td></tr>';
    }).join('');

    var customRows = (k.custom || []).map(function (c, i) {
      return '<tr' + (c.on ? '' : ' class="kpi-off"') + '>' +
        '<td><label class="kchip todo" style="cursor:pointer"><input type="checkbox" class="kxOn" data-i="' + i + '"' +
          (c.on ? ' checked' : '') + (canE ? '' : ' disabled') + ' style="accent-color:var(--fire2);margin-right:5px">' +
          t('on') + '</label></td>' +
        '<td><input class="kxLabel" data-i="' + i + '" value="' + esc(c.label || '') + '"' + (canE ? '' : ' readonly') +
          ' maxlength="60" placeholder="' + esc(t('e.g. Deposit Volume')) + '" style="min-width:150px"></td>' +
        '<td><input class="kxCols" data-i="' + i + '" value="' + esc(c.cols || '') + '"' + (canE ? '' : ' readonly') +
          ' placeholder="' + esc(t('the column in the file')) + '" style="min-width:190px"></td>' +
        '<td>' + modeSel('kxRead' + i, c.read) + '</td>' +
        '<td><input class="kxMatch" data-i="' + i + '" value="' + esc(c.match || '') + '"' + (canE ? '' : ' readonly') +
          ' maxlength="40" placeholder="' + esc(t('word to match')) + '" style="width:110px"></td>' +
        '<td><input class="kxTarget" data-i="' + i + '" type="number" min="0" value="' + esc(c.target || '') + '"' +
          (canE ? '' : ' readonly') + ' style="width:120px"></td>' +
        '<td><input class="kxWeight" data-i="' + i + '" type="number" min="0" max="100" value="' + esc(c.weight || '') + '"' +
          (canE ? '' : ' readonly') + ' style="width:80px"></td>' +
        '<td>' + (canE ? '<button class="danger mini" data-action="kxDel" data-i="' + i + '">&times;</button>' : '') + '</td></tr>';
    }).join('') || '<tr><td colspan="8" class="note">' + t('No KPIs of your own yet. Add one when the file starts carrying something new.') + '</td></tr>';

    return '<div class="panel"><h2>' + svg('percent') + t('What this month measures') +
      (k.saved ? '' : ' <span class="pill dim">' + t('carried from last month') + '</span>') + '</h2>' +
      '<p class="note">' + t('The file is not the same file every month. Switch off a KPI that is not being measured, retype the column a KPI is read from when the header changes, and add a new KPI when the file starts carrying one. Saved against') + ' <b>' + esc(k.month) + '</b> ' + t('only - earlier months keep the set-up they were scored on.') + '</p>' +

      '<div class="tablewrap"><table><thead><tr><th>' + t('KPI') + '</th><th>' + t('Read from column') + '</th>' +
      '<th>' + t('How to read it') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +

      '<h3 style="margin:16px 0 6px;font-size:13px">' + t('KPIs you added') + '</h3>' +
      '<p class="note">' + t('A new measure the file started carrying. Give it a target and a weight and it joins the weighted average like any other - the weight is office-wide, not per station.') + '</p>' +
      '<div class="tablewrap"><table><thead><tr><th>' + t('On') + '</th><th>' + t('Name') + '</th><th>' + t('Read from column') + '</th>' +
      '<th>' + t('How to read it') + '</th><th>' + t('Match') + '</th><th>' + t('Target') + '</th><th>' + t('Weight %') + '</th><th></th></tr></thead><tbody>' +
      customRows + '</tbody></table></div>' +

      (canE ? '<div class="row" style="margin-top:12px;flex-wrap:wrap;gap:8px">' +
        '<button class="ghost" data-action="kxAdd">+ ' + t('Add a KPI') + '</button>' +
        '<div class="spacer"></div>' +
        '<div class="field"><label>' + t('Test against a real file') + '</label>' +
        '<input id="kcFile" type="file" accept=".xlsx,.xls,.csv"></div>' +
        '<button class="ghost" data-action="kcTest">' + svg('eye') + ' ' + t('Read it and show me') + '</button>' +
        '<button class="btn" data-action="kcSave">' + t('Save this month\'s set-up') + '</button></div>'
        : '<p class="note" style="margin-top:10px">' + t('View only.') + '</p>') +
      '<div id="kcTestBox" style="margin-top:10px"></div>' +
      '</div>';
  }
  /* read the form back into the shape the server saves */
  function kpiSetupRead() {
    var kpis = (state._kpiCfg.kpis || []).map(function (d, i) {
      return { key: d.key,
               on: !!document.querySelector('.kcOn[data-i="' + i + '"]:checked'),
               cols: (elById('kcCols_' + i) || document.querySelectorAll('.kcCols')[i] || {}).value || d.cols,
               read: (elById('kcRead' + i) || {}).value || d.read };
    });
    var custom = (state._kpiCfg.custom || []).map(function (c, i) {
      function v(cls, dflt) { var el = document.querySelectorAll('.' + cls)[i]; return el ? el.value : dflt; }
      return { key: c.key, label: v('kxLabel', c.label),
               on: !!document.querySelector('.kxOn[data-i="' + i + '"]:checked'),
               cols: v('kxCols', c.cols), read: (elById('kxRead' + i) || {}).value || c.read,
               match: v('kxMatch', c.match), target: v('kxTarget', c.target), weight: v('kxWeight', c.weight) };
    });
    /* the typed column boxes are read positionally - keep them in step */
    document.querySelectorAll('.kcCols').forEach(function (el, i) { if (kpis[i]) kpis[i].cols = el.value; });
    return { kpis: kpis, custom: custom };
  }
  function kpiSetupSave() {
    var body = kpiSetupRead();
    body.month = state._kpiCfg.month;
    api('kpi_config_save', { body: body })
      .then(function () { state._kpiCfg._touched = false; toast(t('Set-up saved for') + ' ' + body.month, 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function kpiAddCustom() {
    state._kpiCfg.custom = (state._kpiCfg.custom || []).concat([
      { key: '', label: '', on: true, cols: '', read: 'number', match: '', target: 0, weight: 0 }
    ]);
    state._kpiCfg._touched = true;
    renderTab();
  }
  function kpiDelCustom(i) {
    var cur = kpiSetupRead();
    cur.custom.splice(i, 1);
    state._kpiCfg.custom = cur.custom;
    state._kpiCfg._touched = true;
    renderTab();
  }
  /* Read a real file with the CURRENT boxes and report what each KPI found. */
  function kpiTest() {
    var f = elById('kcFile');
    if (!f || !f.files || !f.files[0]) { toast(t('Pick the Excel file first'), 'warn'); return; }
    var box = elById('kcTestBox');
    box.innerHTML = '<div class="skel skel-line"></div><div class="skel skel-line"></div>';
    /* save first, so the test reads exactly what is typed on screen */
    var body = kpiSetupRead();
    body.month = state._kpiCfg.month;
    api('kpi_config_save', { body: body }).then(function () {
      readExcel(f, function (rows) {
        api('kpi_config_test', { body: { month: state._kpiCfg.month, rows: rows } })
          .then(function (d) {
            box.innerHTML =
              '<p class="note">' + t('Read') + ' <b>' + fmt(d.rows) + '</b> ' + t('rows') + '. ' +
              t('A KPI that matched no rows is reading the wrong column.') + '</p>' +
              '<div class="tablewrap"><table><thead><tr><th>KPI</th><th>' + t('Column read') + '</th>' +
              '<th>' + t('Rows with a value') + '</th><th>' + t('Example cell') + '</th><th>' + t('This file gives') + '</th>' +
              '</tr></thead><tbody>' +
              (d.results || []).map(function (r) {
                if (r.off) return '<tr class="kpi-off"><td>' + esc(r.label) + '</td><td colspan="4" class="note">' + t('switched off this month') + '</td></tr>';
                var bad = !r.matched;
                return '<tr><td><b>' + esc(r.label) + '</b></td>' +
                  '<td class="note">' + esc(r.cols) + '</td>' +
                  '<td>' + (bad ? '<span class="pill bad">0</span>' : '<span class="pill ok">' + fmt(r.matched) + ' / ' + fmt(r.rows) + '</span>') + '</td>' +
                  '<td class="note">' + (r.sample ? esc(r.sample) : '-') + '</td>' +
                  '<td><b>' + fmt(r.value) + '</b></td></tr>';
              }).join('') + '</tbody></table></div>';
          })
          .catch(function (e) { box.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
      });
    }).catch(function (e) { box.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; });
  }

  /* ---------------- one officer's three lists, as Excel ----------------
   *
   * The OM asked for these separately because they are three different jobs:
   * the untouched list is a route to walk, the served list is a month to check,
   * the whole round is the officer's territory. Each is built as a laid-out
   * sheet rather than a raw dump - a title block, a count, then the agents
   * grouped under LIST A, B, C, D, E (and F, "not on the list", for the whole
   * round), alphabetical inside each band, with a band heading and a running
   * number so a printed page can be ticked off door by door.
   */
  /* each list downloads from its own panel heading, so it is obvious which
   * list the file will contain */
  function listBtn(which) {
    return ' <button class="ghost mini" data-action="bdList" data-w="' + which + '">' +
      svg('download') + ' ' + t('Excel') + '</button>';
  }
  var BAND_ORDER = ['A', 'B', 'C', 'D', 'E', 'F'];
  var BAND_TITLE = {
    A: 'LIST A  -  above 2,000,000',
    B: 'LIST B  -  above 1,000,000',
    C: 'LIST C  -  above 500,000',
    D: 'LIST D  -  above 100,000',
    E: 'LIST E  -  above 50,000',
    F: 'NOT ON THE HIGH-EARNER LIST'
  };
  /* LIST A first, then alphabetical by name inside every band */
  function byBandThenName(a, b) {
    var x = BAND_ORDER.indexOf(a.band || 'F'), y = BAND_ORDER.indexOf(b.band || 'F');
    if (x !== y) return x - y;
    return String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' });
  }
  function bdoListXls(which) {
    var d = state._bdDetail;
    if (!d) { toast(t('Open the BDO first'), 'warn'); return; }
    var rows, title, note;
    if (which === 'served') {
      rows = (d.heServed || []).slice();
      title = 'HIGH EARNERS SERVED';
      note = 'The high earners in his round he has already served this month.';
    } else if (which === 'notserved') {
      rows = (d.heLeft || []).slice();
      title = 'HIGH EARNERS NOT SERVED';
      note = 'The money still sitting in his round. Work down from LIST A.';
    } else {
      rows = (d.base || []).slice();
      title = 'HIS WHOLE ROUND';
      note = 'Every agent in his round this month, high earners first.';
    }
    rows.sort(byBandThenName);
    if (!rows.length) { toast(t('Nothing to download in that list'), 'warn'); return; }

    var showServed = (which !== 'notserved');
    var head = ['#', 'LIST', 'AGENT NAME', 'ACCOUNT', 'PHONE', 'BRANCH', 'PHYSICAL LOCATION', 'SA STATION'];
    head.push(showServed ? 'SERVED' : 'AGENT STATUS');

    var aoa = [];
    aoa.push(['IMANI SUPERDEALER  -  ' + title]);
    aoa.push([d.name + '   (' + d.bdo + ')']);
    aoa.push([d.month + (d.base && d.base.length && d.base[0].station ? '   ' + d.base[0].station : '') +
              '     generated ' + nowStamp() + ' EAT']);
    aoa.push([note]);
    aoa.push([]);
    aoa.push([rows.length + ' agents   -   ' + bandTally(rows)]);
    aoa.push([]);
    aoa.push(head);

    var seen = {}, num = 0;
    rows.forEach(function (a) {
      var band = a.band || 'F';
      if (!seen[band]) {                       /* a heading before each band */
        seen[band] = true;
        aoa.push([]);
        aoa.push([BAND_TITLE[band] + '   (' + rows.filter(function (x) { return (x.band || 'F') === band; }).length + ')']);
      }
      num++;
      var line = [num, band, a.name || '', a.acc || '', a.phone || '', a.branch || '',
                  a.location || '', a.station || ''];
      line.push(showServed
        ? (a.served === false ? 'NOT SERVED' : (a.servedAt || 'YES'))
        : (a.active || 'unknown'));
      aoa.push(line);
    });

    xlSave(d.bdo + '_' + which.replace('notserved', 'not_served') + '_' + d.month,
      [xlFromAoa(title.slice(0, 28), aoa,
        [{ wch: 5 }, { wch: 7 }, { wch: 30 }, { wch: 18 }, { wch: 15 },
         { wch: 20 }, { wch: 32 }, { wch: 14 }, { wch: 18 }],
        { title: 'IMANI SUPERDEALER  -  ' + title, sub: d.name + '   (' + d.bdo + ')   ' + d.month + '   ·   ' + note,
          cellStyle: function (i, v) {
            return v === 'NOT SERVED' ? { bold: true, color: XLC.red } : null;
          } })]);
    toast(t('Downloaded'), 'ok');
  }
  function bandTally(rows) {
    return BAND_ORDER.map(function (b) {
      var n = rows.filter(function (x) { return (x.band || 'F') === b; }).length;
      return n ? (b === 'F' ? 'not listed: ' + n : 'LIST ' + b + ': ' + n) : null;
    }).filter(Boolean).join('   ') || '-';
  }
  function nowStamp() {
    var n = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; };
    return n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate()) + ' ' + p(n.getHours()) + ':' + p(n.getMinutes());
  }

  /* ---------------- high-earner report: Excel or Word ----------------
   *
   * The OM needs this off the screen and into somebody's hands - a workbook to
   * work through, or a printed document to carry into a meeting with an
   * officer. Word is produced as a self-contained HTML document saved as .doc,
   * which Word opens and formats natively: no library, no server round trip,
   * and it prints the way it looks.
   */
  function heReport(bdo, fmtKind, month) {
    var m = month || state._bdMonth || state.openMonth || curMonth();
    var qs = '&month=' + m + (bdo ? '&bdo=' + encodeURIComponent(bdo) : '');
    toast(t('Building the report...'), 'ok');
    api('he_report', { qs: qs }).then(function (d) {
      var offs = d.officers || [];
      if (!offs.length) { toast(t('No high earners in any round for this month.'), 'warn'); return; }
      if (fmtKind === 'word') heReportWord(d); else heReportExcel(d);
    }).catch(function (e) { toast(e.message, 'err'); });
  }
  function heRowsFor(p, servedList) {
    return (servedList ? p.served : p.notServed).map(function (a) {
      var row = { 'LIST': a.band, 'Agent': a.name, 'Account': a.acc, 'Phone': a.phone || '',
                  'Branch': a.branch || '', 'Location': a.location || '', 'SA Station': a.station || '' };
      if (servedList) row['Served at'] = a.servedAt || '';
      else row['Agent status'] = a.active || '';
      return row;
    });
  }
  function heReportExcel(d) {
    var when = 'Month: ' + (d.monthName || d.month || '') + (d.station ? '   Station: ' + d.station : '');
    /* summary first: who is sitting on the most untouched money */
    var sheets = [xlAuto('Summary', (d.officers || []).map(function (p) {
      return { 'BDO': p.name, 'Username': p.bdo, 'High earners in round': p.total,
               'Served': p.servedCount, 'NOT served': p.leftCount,
               'Covered %': p.total ? Math.round(p.servedCount / p.total * 100) : '' };
    }), { title: 'HIGH EARNERS - WHO IS SITTING ON THE MONEY', sub: when })];
    /* one sheet per officer: the untouched ones first, then the served */
    var used = {};
    (d.officers || []).forEach(function (p) {
      var rows = [];
      heRowsFor(p, false).forEach(function (r) { r['Status'] = 'NOT SERVED'; rows.push(r); });
      heRowsFor(p, true).forEach(function (r) { r['Status'] = 'SERVED'; rows.push(r); });
      if (!rows.length) rows = [{ 'LIST': '', 'Agent': 'No high earners in this round' }];
      /* Excel sheet names: 31 chars, no []:*?/\ - and never the same name twice */
      var nm = String(p.name || p.bdo).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 28) || 'BDO';
      var i = 2; var base = nm;
      while (used[nm.toLowerCase()]) nm = base.slice(0, 26) + ' ' + (i++);
      used[nm.toLowerCase()] = true;
      sheets.push(xlAuto(nm, rows, {
        title: String(p.name || p.bdo).toUpperCase(), sub: when,
        /* not served, in red: that is the whole list */
        cellStyle: function (i, v) {
          return v === 'NOT SERVED' ? { bold: true, color: XLC.red }
               : (v === 'SERVED' ? { bold: true, color: XLC.green } : null);
        }
      }));
    });
    xlSave('high_earners_' + (d.bdo ? d.bdo + '_' : 'team_') + d.month +
           (d.station ? '_' + d.station : ''), sheets);
    toast(t('Downloaded'), 'ok');
  }
  function heReportWord(d) {
    function tbl(list, served) {
      if (!list.length) {
        return '<p class="none">' + (served ? 'None served yet.' : 'Nothing left - every high earner here is served.') + '</p>';
      }
      return '<table><thead><tr><th>LIST</th><th>Agent</th><th>Account</th><th>Phone</th>' +
        '<th>Branch</th><th>Location</th><th>' + (served ? 'Served at' : 'Status') + '</th></tr></thead><tbody>' +
        list.map(function (a) {
          return '<tr><td class="band">' + esc(a.band) + '</td><td><b>' + esc(a.name) + '</b></td>' +
            '<td>' + esc(a.acc) + '</td><td>' + esc(a.phone || '-') + '</td>' +
            '<td>' + esc(a.branch || '-') + '</td><td>' + esc(a.location || '-') + '</td>' +
            '<td>' + (served ? esc(a.servedAt || 'yes')
                             : '<span class="no">NOT SERVED</span>' + (a.active === 'INACTIVE' ? ' (inactive)' : '')) +
            '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    var title = d.bdo ? ('High earners - ' + ((d.officers[0] && d.officers[0].name) || d.bdo))
                      : 'High earners - whole team';
    var body = (d.officers || []).map(function (p) {
      var cov = p.total ? Math.round(p.servedCount / p.total * 100) : 0;
      return '<h2>' + esc(p.name) + '</h2>' +
        '<p class="meta"><b>' + p.total + '</b> high earners in his round &nbsp;&middot;&nbsp; ' +
        '<b>' + p.servedCount + '</b> served &nbsp;&middot;&nbsp; ' +
        '<b class="no">' + p.leftCount + '</b> still untouched &nbsp;&middot;&nbsp; ' + cov + '% covered</p>' +
        '<h3>Still untouched &mdash; the money left in this round</h3>' + tbl(p.notServed, false) +
        '<h3>Already served</h3>' + tbl(p.served, true);
    }).join('<div class="brk"></div>');

    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
      'xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
      '<style>' +
      '@page { size: A4 landscape; margin: 1.6cm; }' +
      'body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; color: #222; }' +
      'h1 { font-size: 18pt; margin: 0 0 2pt; color: #b34700; }' +
      '.sub { color: #666; font-size: 9.5pt; margin: 0 0 14pt; }' +
      'h2 { font-size: 13pt; margin: 16pt 0 2pt; color: #b34700; border-bottom: 1.5pt solid #b34700; padding-bottom: 3pt; }' +
      'h3 { font-size: 10.5pt; margin: 10pt 0 4pt; color: #444; text-transform: uppercase; letter-spacing: .5pt; }' +
      '.meta { margin: 4pt 0 8pt; font-size: 10pt; }' +
      'table { border-collapse: collapse; width: 100%; margin-bottom: 8pt; }' +
      'th { background: #f2e6dc; border: .5pt solid #c8b8ac; padding: 4pt 5pt; text-align: left; font-size: 9pt; text-transform: uppercase; }' +
      'td { border: .5pt solid #d8ccc2; padding: 4pt 5pt; font-size: 9.5pt; }' +
      '.band { font-weight: bold; text-align: center; background: #faf3ee; }' +
      '.no { color: #b3001b; font-weight: bold; }' +
      '.none { color: #666; font-style: italic; }' +
      '.brk { page-break-after: always; }' +
      '.tot { margin-top: 12pt; padding-top: 6pt; border-top: 1pt solid #999; font-size: 10pt; }' +
      '</style></head><body>' +
      '<h1>IMANI SUPERDEALER &mdash; ' + esc(title) + '</h1>' +
      '<p class="sub">' + esc(d.month) + (d.station ? ' &middot; ' + esc(d.station) : ' &middot; all stations') +
      ' &middot; generated ' + esc(d.generatedAt) + ' EAT</p>' +
      '<p class="tot"><b>' + d.totals.total + '</b> high earners across these rounds &middot; ' +
      '<b>' + d.totals.served + '</b> served &middot; <b class="no">' + d.totals.left + '</b> still untouched.</p>' +
      body + '</body></html>';

    var blob = new Blob(['﻿', html], { type: 'application/msword' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'high_earners_' + (d.bdo ? d.bdo + '_' : 'team_') + d.month +
                 (d.station ? '_' + d.station : '') + '.doc';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    toast(t('Downloaded'), 'ok');
  }

  /* HOW MUCH PROOF THIS ONE OFFICER OWES.
   * The office rule is the default and most officers stay on it; this is for
   * the man the OM wants to hold to a stricter standard - or release from one -
   * without changing what the whole team has to do. */
  function officerRulesPanel(d) {
    var R = d.rules;
    function pick(id, cur, office, opts) {
      return '<select id="' + id + '"><option value=""' + (cur === '' ? ' selected' : '') + '>' +
        t('Follow the office rule') + ' (' + t(opts[office] || office) + ')</option>' +
        Object.keys(opts).map(function (k) {
          return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + t(opts[k]) + '</option>';
        }).join('') + '</select>';
    }
    var mayPartner = R.partnerClaim === 'allow';
    var overridden = R.serveReceipt !== '' || R.wakeReceipt !== '' || mayPartner;
    return '<div class="panel"><h2>' + svg('camera') + t('Proof rules for this BDO') +
      (overridden ? ' <span class="pill fire">' + t('own rule') + '</span>'
                  : ' <span class="pill dim">' + t('office rule') + '</span>') + '</h2>' +
      '<p class="note">' + t('Set the standard on the man, not on the whole team. Leave both on "follow the office rule" and he changes whenever the office setting changes.') + '</p>' +
      '<div class="row" style="flex-wrap:wrap;gap:10px">' +
      '<div class="field"><label>' + t('Serving receipt photo') + '</label>' +
      pick('orServe', R.serveReceipt, R.officeServe,
           { required: 'Compulsory - no serve without a photo', optional: 'Optional' }) + '</div>' +
      '<div class="field"><label>' + t('Waking proof') + '</label>' +
      pick('orWake', R.wakeReceipt, R.officeWake,
           { photo: 'Photo only - a typed note is not accepted', photo_or_note: 'Photo OR a typed commitment' }) + '</div>' +
      /*
       * PARTNER WORK, FOR THIS MAN ONLY.
       *
       * The default stays what it has been since v1.56.0: an agent the file
       * credits to the partner is the OM's to award. This lifts it for one
       * named officer - the man who works a partner area every week and would
       * otherwise ask permission for each agent, until asking becomes a phone
       * call and then becomes nothing at all.
       *
       * Deliberately per-man and not an office switch: an office switch is the
       * old free-for-all with extra steps.
       */
      '<div class="field"><label>' + t('Partner-served agents') + '</label>' +
      '<select id="orPartner">' +
      '<option value=""' + (mayPartner ? '' : ' selected') + '>' + t('Ask the OM - he awards them') + '</option>' +
      '<option value="allow"' + (mayPartner ? ' selected' : '') + '>' + t('He may take them himself') + '</option>' +
      '</select></div>' +
      '<button class="btn" data-action="orSave" data-bdo="' + esc(d.bdo) + '">' + t('Save his rules') + '</button>' +
      (mayPartner
        ? '<p class="note" style="flex-basis:100%"><span class="pill fire">' + t('trusted with partner work') + '</span> ' +
          t('Every agent he takes this way is written to the audit trail, so the trust can be checked and withdrawn.') + '</p>'
        : '') +
      '</div></div>';
  }
  function officerRulesSave(bdo) {
    api('bdo_rules_save', { body: { bdo: bdo,
        serveReceipt: elById('orServe').value, wakeReceipt: elById('orWake').value,
        partnerClaim: elById('orPartner') ? elById('orPartner').value : '' } })
      .then(function (r) {
        toast(t('Saved') + ' - ' + t('serving') + ': ' + r.effectiveServe + ', ' + t('waking') + ': ' + r.effectiveWake, 'ok');
        renderTab();
      })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /* Officer workbook: the summary, then one sheet holding every untouched high
   * earner across the whole team - the call list the OM actually works from. */
  function bdosDownload() {
    var d = state._bdos;
    if (!d) { toast(t('Load a month first'), 'warn'); return; }
    var rows = (d.rows || []).map(function (r) {
      return { 'BDO': r.name, 'Username': r.bdo, 'Base': r.base, 'Served': r.served,
               'Still to serve': r.left, 'Covered %': r.coverage == null ? '' : r.coverage,
               'High earners': r.he, 'HE served': r.heServed, 'HE untouched': r.heLeft,
               'A left': r.bandsLeft.A, 'B left': r.bandsLeft.B, 'C left': r.bandsLeft.C,
               'D left': r.bandsLeft.D, 'E left': r.bandsLeft.E,
               'Weighted score': r.score == null ? '' : r.score, 'Flags': r.flags };
    });
    xlOne('BDOs', rows, 'bdo_window_' + (d.month || '') + (d.station ? '_' + d.station : ''),
          { title: 'EVERY OFFICER, SIDE BY SIDE',
            sub: 'Month: ' + (d.monthName || d.month || '') + (d.station ? '   Station: ' + d.station : ''),
            cols: [{ h: 'Covered %', fmt: '0.0' }, { h: 'Weighted score', fmt: '0.0' }] });
    toast(t('Downloaded'), 'ok');
  }

  /* ---------------- Flags (OM / management): all KPI, all BDO, live search ----- */
  function viewFlags(v) {
    var m = state._flagsMonth || state.openMonth || curMonth();
    state._flagsMonth = m;
    api('flags_get', { qs: '&month=' + m }).then(function (d) {
      state._flags = d;
      var KL = { served: 'Served', visit: 'Visit', apk: 'APK', active: 'Active' };
      /* per-BDO x per-KPI grid: matched (both agree) vs flagged (mismatch) */
      /* only management may forgive - the server enforces it too */
      var canClear = isManager();
      var gridRows = (d.grid || []).map(function (g) {
        function cell(k) { return '<td><span class="pill ok">' + g[k].m + '</span> <span class="pill bad">' + g[k].f + '</span></td>'; }
        return '<tr><td><b>' + esc(g.bdo) + '</b></td>' +
          cell('served') + cell('visit') + cell('apk') + cell('active') +
          '<td><b>' + g.matched + '</b></td><td><b>' + g.flagged + '</b></td>' +
          (canClear ? '<td>' + (g.flagged
            ? '<button class="ghost sm" data-action="flClearOne" data-bdo="' + esc(g.bdo) + '">' + t('Clear his flags') + '</button>'
            : '<span class="note">&mdash;</span>') + '</td>' : '') +
          '</tr>';
      }).join('') || '<tr><td colspan="8" class="note">' + t('No live BDO marks in this month yet.') + '</td></tr>';

      function detailRow(r, isFlag) {
        return '<tr class="fl-row" data-bdo="' + esc(r.bdo).toLowerCase() + '" data-kpi="' + esc(r.kpi || '') + '" data-search="' +
          esc((r.bdo + ' ' + (r.agent_name || '') + ' ' + (r.acc || '') + ' ' + (r.branch || '') + ' ' + (r.station || '')).toLowerCase()) + '">' +
          '<td><span class="pill ' + (isFlag ? 'bad' : 'ok') + '">' + (isFlag ? t('MISMATCH') : t('MATCHED')) + '</span></td>' +
          '<td>' + esc(r.bdo) + '</td><td>' + esc(KL[r.kpi] || r.kpi) + '</td>' +
          '<td class="c-name">' + esc(r.agent_name || '') + '<div class="note">' + esc(r.acc || '') + '</div></td>' +
          '<td>' + esc(r.branch || '-') + '</td><td>' + esc(r.station || '-') + '</td>' +
          '<td class="note">' + esc(r.detail || '') + '</td>' +
          '<td>' + (r.bdo_response === 'CONFIRMED'
              ? '<span class="pill gold">' + t('BDO confirms') + '</span>'
            : r.bdo_response === 'DISPUTED'
              ? '<span class="pill ok">' + t('BDO disputes') + '</span><div class="note">' + esc(r.bdo_note || '') + '</div>'
            : (isFlag ? '<span class="pill dim">' + t('no answer yet') + '</span>' : '')) + '</td>' +
          '<td class="note">' + esc(kpiWhen(r)) +
            (isFlag && r.kpi_at ? '<div class="note dim">' + t('flagged') + ' ' + esc((r.at || '').slice(0, 16)) + '</div>' : '') +
            /* Clearing forgives the flag but never forgets it: a claim that has
             * been let go before says so, so a repeat offender is visible. */
            (isFlag && r.cleared_before ? '<div><span class="pill fire">' + t('forgiven') + ' ' + r.cleared_before + 'x</span></div>' : '') +
          '</td></tr>';
      }
      var mmRows = (d.flags || []).map(function (r) { return detailRow(r, true); }).join('');
      var okRows = (d.matched || []).map(function (r) { return detailRow(r, false); }).join('');

      /* filter chips (KPI + BDO) rendered as data-attribute filters so search
       * stays entirely client-side and instant */
      var bdoOpts = '<option value="">' + t('All BDOs') + '</option>' + (d.grid || []).map(function (g) {
        return '<option value="' + esc(g.bdo).toLowerCase() + '">' + esc(g.bdo) + '</option>';
      }).join('');

      v.innerHTML =
        '<h1 class="page-title">' + t('Flags') + '</h1>' +
        '<p class="page-sub">' + t('Every BDO live mark cross-checked against the uploaded performance file. Matched = both agree, Mismatch = the file said NOT.') + '</p>' +
        '<div class="toolbar"><div class="field"><label>' + t('Month') + '</label><input id="flMonth" type="month" value="' + esc(m) + '"></div>' +
        '<button class="btn" data-action="flLoad">' + t('Load') + '</button></div>' +
        '<div class="panel"><h2>' + svg('percent') + t('Per BDO x KPI') + ' &mdash; ' + t('matched vs mismatch') + '</h2>' +
        '<p class="note">' + t('Green = matched, red = mismatch. Bigger red = more suspicious claims.') + '</p>' +
        '<div class="tablewrap"><table><thead><tr><th>BDO</th><th>Served</th><th>Visit</th><th>APK</th><th>Active</th><th>' + t('Matched') + '</th><th>' + t('Flagged') + '</th>' + (canClear ? '<th></th>' : '') + '</tr></thead><tbody>' + gridRows + '</tbody></table></div>' +
        /* One button forgives the whole month. The agents keep the status the
         * BDO gave them; only the accusation goes. The next performance upload
         * raises it again if the file still disagrees - and it can be cleared
         * again, with the count of past pardons showing on the row. */
        (canClear && (d.flags || []).length
          ? '<div class="row" style="margin-top:12px;justify-content:flex-end;align-items:center;gap:10px">' +
            '<span class="note">' + t('Clearing keeps every agent exactly as the BDO marked him. The claim is forgiven, not forgotten - it is recorded and re-raised if the next file still disagrees.') + '</span>' +
            '<button class="danger" data-action="flClearAll">' + svg('check') + ' ' + t('Clear all flags') + ' (' + (d.flags || []).length + ')</button></div>'
          : '') +
        '</div>' +
        '<div class="panel"><h2>' + svg('users') + t('Every claim') + '</h2>' +
        '<div class="row fbox' + (state._fboxOpen ? ' open' : '') + '" style="margin-bottom:8px">' +
        '<div class="field fbox-keep" style="flex:1;min-width:180px"><label>' + t('Search') + '</label><input id="flSearch" placeholder="' + esc(t('BDO, agent name, acc, branch, station')) + '"></div>' +
        fboxButton(0) +
        '<div class="field"><label>' + t('BDO') + '</label><select id="flBdo">' + bdoOpts + '</select></div>' +
        '<div class="field"><label>KPI</label><select id="flKpi"><option value="">' + t('Any') + '</option>' +
        ['served','visit','apk','active'].map(function (k) { return '<option value="' + k + '">' + KL[k] + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>' + t('Status') + '</label><select id="flStatus"><option value="">' + t('All') + '</option><option value="ok">' + t('Matched') + '</option><option value="bad">' + t('Mismatch') + '</option></select></div>' +
        '<button class="ghost" data-action="flClear">' + t('Clear') + '</button></div>' +
        '<div class="tablewrap tall"><table><thead><tr><th>' + t('Status') + '</th><th>BDO</th><th>KPI</th><th>' + t('Agent') + '</th><th>' + t('Branch') + '</th><th>' + t('Station') + '</th><th>' + t('Detail') + '</th><th>' + t('BDO answer') + '</th><th>' + t('When') + '</th></tr></thead><tbody id="flBody">' + mmRows + okRows + '</tbody></table></div>' +
        '<div class="note" style="margin-top:6px"><b>' + (d.flags || []).length + '</b> ' + t('mismatch') + ' &middot; <b>' + (d.matched || []).length + '</b> ' + t('matched') + ' &middot; <span id="flShown">' + ((d.flags || []).length + (d.matched || []).length) + '</span> ' + t('shown') + '</div>' +
        '</div>';
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  /* Forgiving flags. The OM is overruling the file in favour of the BDO's own
   * word, so the agents' statuses are left exactly as the BDO set them. What
   * disappears is only the accusation. */
  function flagsClearAsk(bdo) {
    var d = state._flags || {};
    var n = bdo
      ? (d.flags || []).filter(function (r) { return (r.bdo || '').toLowerCase() === bdo.toLowerCase(); }).length
      : (d.flags || []).length;
    openModal('<h2>' + (bdo ? t('Clear flags for') + ' ' + esc(bdo) : t('Clear every flag')) + '?</h2>' +
      '<p class="note">' + n + ' ' + t('flags in') + ' ' + esc(state._flagsMonth || '') + '.</p>' +
      '<ul class="note" style="margin:10px 0 0 18px;line-height:1.7">' +
      '<li>' + t('Every agent keeps the status the BDO gave him - nothing is reverted.') + '</li>' +
      '<li>' + t('Who cleared it and when is recorded permanently.') + '</li>' +
      '<li>' + t('If the next performance upload still disagrees, the flag comes back - and the row will show how many times it has been forgiven.') + '</li></ul>' +
      '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
      '<button class="danger" data-action="flClearGo" data-bdo="' + esc(bdo) + '">' + t('Clear them') + '</button></div>');
  }
  function flagsClearGo(bdo) {
    api('flags_clear', { body: { month: state._flagsMonth, bdo: bdo } })
      .then(function (r) { closeModal(); toast(t('Cleared') + ' ' + r.cleared, 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  /* Flags workbook: Summary grid first, then ONE SHEET PER BDO listing every
   * flag he collected across all KPIs (plus his matched claims underneath). */
  function flagsDownload() {
    var d = state._flags;
    if (!d) { toast(t('Load a month first'), 'warn'); return; }
    var KL = { served: 'Served', visit: 'Visit', apk: 'APK', active: 'Activeness' };
    var sheets = [xlAuto('Summary', (d.grid || []).map(function (g) {
      return { 'BDO': g.bdo,
               'Served OK': g.served.m, 'Served FLAG': g.served.f,
               'Visit OK': g.visit.m, 'Visit FLAG': g.visit.f,
               'APK OK': g.apk.m, 'APK FLAG': g.apk.f,
               'Active OK': g.active.m, 'Active FLAG': g.active.f,
               'Total matched': g.matched, 'Total flagged': g.flagged };
    }), { title: 'WHAT THE FILE CONFIRMED, AND WHAT IT DID NOT',
          sub: 'Month: ' + (d.monthName || d.month || '') })];
    /* group rows per BDO */
    var perBdo = {};
    (d.flags || []).forEach(function (r) { (perBdo[r.bdo] = perBdo[r.bdo] || { f: [], m: [] }).f.push(r); });
    (d.matched || []).forEach(function (r) { (perBdo[r.bdo] = perBdo[r.bdo] || { f: [], m: [] }).m.push(r); });
    var used = { 'summary': true };
    Object.keys(perBdo).sort().forEach(function (b) {
      var rows = perBdo[b].f.map(function (r) {
        return { 'Status': 'FLAG', 'KPI': KL[r.kpi] || r.kpi, 'Agent': r.agent_name || '', 'Acc': r.acc || '',
                 'Branch': r.branch || '', 'SA Station': r.station || '', 'Detail': r.detail || '',
                 'When BDO did the KPI': kpiWhen(r), 'When flagged': (r.at || '').slice(0, 16) };
      }).concat(perBdo[b].m.map(function (r) {
        return { 'Status': 'MATCHED', 'KPI': KL[r.kpi] || r.kpi, 'Agent': r.agent_name || '', 'Acc': r.acc || '',
                 'Branch': r.branch || '', 'SA Station': r.station || '', 'Detail': '',
                 'When BDO did the KPI': kpiWhen(r), 'When flagged': '' };
      }));
      if (!rows.length) return;
      /* sheet names: <=31 chars, no []:*?/\ and unique */
      var name = String(b).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 28) || 'bdo';
      var base = name, i = 2;
      while (used[name.toLowerCase()]) name = base.slice(0, 25) + ' ' + (i++);
      used[name.toLowerCase()] = true;
      sheets.push(xlAuto(name, rows, {
        title: String(b).toUpperCase(), sub: 'Month: ' + (d.monthName || d.month || ''),
        cellStyle: function (i, v) {
          return i === 0 ? { color: v === 'FLAG' ? XLC.red : XLC.green, bold: true } : null;
        }
      }));
    });
    xlSave('flags_' + (d.month || ''), sheets);
    toast(t('Flags workbook downloaded - one sheet per BDO'), 'ok');
  }
  /* live client-side filter over the flags list */
  function flApply() {
    var q = (elById('flSearch') ? elById('flSearch').value.trim().toLowerCase() : '');
    var b = (elById('flBdo') ? elById('flBdo').value : '');
    var k = (elById('flKpi') ? elById('flKpi').value : '');
    var s = (elById('flStatus') ? elById('flStatus').value : '');
    var rows = document.querySelectorAll('#flBody tr.fl-row');
    var shown = 0;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var ok = true;
      if (q && (r.getAttribute('data-search') || '').indexOf(q) < 0) ok = false;
      if (ok && b && r.getAttribute('data-bdo') !== b) ok = false;
      if (ok && k && r.getAttribute('data-kpi') !== k) ok = false;
      if (ok && s) {
        var isMismatch = r.querySelector('.pill.bad') !== null;
        if (s === 'ok' && isMismatch) ok = false;
        if (s === 'bad' && !isMismatch) ok = false;
      }
      r.style.display = ok ? '' : 'none';
      if (ok) shown++;
    }
    var t2 = elById('flShown'); if (t2) t2.textContent = shown;
  }

  /* ---------------- Messages (every member's box) ---------------- */
  function viewInbox(v) {
    /* Opening the tab IS reading them - clear the nav badge. Messages no longer
     * appear anywhere else, so this badge is the only nudge he gets. */
    api('messages_seen', { body: {}, silent: true }).then(function () {
      state.unreadMsgs = 0; paintBadges();
    }, function () {});
    api('messages_get').then(function (msgs) {
      var rows = (msgs || []).map(function (m2) {
        var kindPill = m2.kind === 'feedback' ? '<span class="pill fire">' + t('MARKET FEEDBACK') + '</span> '
          : m2.kind === 'reply' ? '<span class="pill gold">' + t('REPLY') + '</span> ' : '';
        var toTag = m2.to_user === '' ? '<span class="pill dim">' + t('everyone') + '</span>'
          : m2.to_user === 'mgmt' ? '<span class="pill gold">' + t('to management') + '</span>'
          : '<span class="pill ok">' + t('to you') + '</span>';
        return '<div class="msg-item">' +
          '<div class="msg-head"><b>' + esc(m2.from_user) + '</b> ' + toTag + ' <span class="note">' + esc((m2.at || '').slice(0, 16)) + '</span></div>' +
          '<div class="msg-body">' + kindPill + esc(m2.body) + '</div>' +
          '<div class="row" style="margin-top:6px">' +
          (m2.from_user !== state.user.username ? '<button class="ghost tiny" data-action="msgReply" data-id="' + m2.id + '" data-from="' + esc(m2.from_user) + '" data-body="' + esc(m2.body) + '">' + t('Reply') + '</button>' : '') +
          '<button class="ghost tiny" data-action="msgDismiss" data-id="' + m2.id + '">' + t('Delete for me') + '</button></div></div>';
      }).join('') || '<div class="note">' + t('No messages yet.') + '</div>';
      /*
       * ONE PLACE TO WRITE, whoever you are.
       *
       * Management composing an announcement and an officer sending market
       * feedback are the same act - they were two panels with two headings, and
       * a team leader who may do both saw both stacked above his own box.
       *
       * A panel holding one thing is named after that thing (the same rule the
       * navigation follows for a group holding one screen), so nobody is shown a
       * vague heading with a single form under it.
       */
      var writeBits = [];
      if (can('reports', 'e')) writeBits.push({
        h: t('Announcement to members'),
        b: '<div class="row"><div class="field"><label>' + t('To') + '</label><select id="msgTo"><option value="">' + t('All members') + '</option></select></div>' +
           '<div class="field" style="flex:1;min-width:220px"><label>' + t('Message') + '</label>' +
           '<input id="msgBody" placeholder="' + esc(t('Type the announcement...')) + '" maxlength="500"></div>' +
           '<button class="btn" data-action="msgSend">' + t('Send') + '</button></div>' +
           '<div id="msgSent" style="margin-top:10px"></div>'
      });
      if (can('mybase', 'e')) writeBits.push({
        h: t('Market feedback to management'),
        b: '<p class="note">' + t('What you face in the market goes straight to your team leader and the operational manager.') + '</p>' +
           '<div class="row"><input id="fbBody" maxlength="500" style="flex:1;min-width:220px" placeholder="' + esc(t('e.g. agents in Kaloleni complain about float delays...')) + '">' +
           '<button class="btn" data-action="fbSend">' + t('Send to management') + '</button></div>'
      });
      var compose = '';
      if (writeBits.length === 1) {
        compose = '<div class="panel"><h2>' + svg('mail') + writeBits[0].h + '</h2>' + writeBits[0].b + '</div>';
      } else if (writeBits.length) {
        compose = '<div class="panel"><h2>' + svg('mail') + t('Write a message') + '</h2>' +
          writeBits.map(function (w, i) {
            return '<div' + (i ? ' class="sec"' : '') + '><h3 class="sec-sub">' + w.h + '</h3>' + w.b + '</div>';
          }).join('') + '</div>';
      }
      v.innerHTML =
        '<h1 class="page-title">' + t('Messages') + '</h1>' +
        '<p class="page-sub">' + t('Newest first. Reply to the sender, or delete a message from your own box once read.') + '</p>' +
        compose +
        '<div class="panel"><h2>' + svg('mail') + t('Your box') + '</h2>' + rows + '</div>';
      if (can('reports', 'e')) msgMgrLoad();
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }

  /* ---------------- Data Manager (OM/superadmin) ---------------- */
  function viewData(v) {
    Promise.all([api('uploads_list'), api('members_list'),
                 can('dashboard', 'e') ? api('dashboard') : Promise.resolve(null),
                 /* who works which days - the grid that decides what counts as MISS */
                 api('daily_reports_get').catch(function () { return null; })]).then(function (rr) {
      var ups = rr[0].rows || [];
      var members = (rr[1] || []).filter(function (m) { return m.username !== state.user.username; });
      var cfg = rr[2], wd = rr[3];
      var upRows = ups.map(function (u) {
        return '<tr><td>' + esc((u.at || '').slice(0, 16)) + '</td><td>' + esc(u.month) + '</td><td>' + esc(u.week || '-') + '</td>' +
          '<td>' + esc(u.label) + (Number(u.final) ? ' <span class="pill ok">' + t('FINAL') + '</span>' : '') + '</td><td>' + esc(u.by_user) + '</td><td>' + fmt(u.rows_count) + '</td>' +
          '<td><button class="ghost mini" data-action="upRename" data-id="' + u.id + '" data-label="' + esc(u.label) + '">Rename</button> ' +
          '<button class="danger mini" data-action="upErase" data-id="' + u.id + '" data-label="' + esc(u.label) + '">Erase</button></td></tr>';
      }).join('') || '<tr><td colspan="7" class="note">No uploads registered yet. New uploads appear here with their date and time.</td></tr>';
      var memChecks = members.map(function (m) {
        return '<label class="kchip todo" style="cursor:pointer"><input type="checkbox" class="mSel" value="' + esc(m.username) + '" style="accent-color:var(--fire2);margin-right:5px">' + esc(m.name) + ' (' + esc(m.username) + ')</label>';
      }).join(' ');
      /* THE RULES OF THE GAME - which KPIs everyone sees, the APK version that
       * counts, and what proof the field must attach. This is configuration, so
       * it lives here with the other management controls instead of crowding
       * the OM's dashboard. (Admin proper is superadmin-only; the OM must be
       * able to reach these, and he does reach Data Manager.)
       * NOTE: the loop variable below is `def`, never `t` - `t` is the
       * translator, and shadowing it blanks the whole page. */
      var visibleKpis = String((cfg && cfg.visibleKpis) || '').split(',');
      var rulesPanel = cfg
        ? '<div class="panel"><h2>' + svg('target') + t('Dashboard & field rules') + '</h2>' +
          '<p class="note" style="margin-bottom:10px">' + t('Ticked KPIs appear on everyone\'s dashboard. APK counts only when an agent reads the required version or newer.') + '</p>' +
          '<div class="row" style="align-items:center">' +
          OFFICE_DEFS.map(function (def) {
            var on = visibleKpis.indexOf(def.key) >= 0;
            return '<label class="tgl' + (on ? ' on' : '') + '" style="cursor:pointer">' +
              '<input type="checkbox" class="kpivis" value="' + def.key + '"' + (on ? ' checked' : '') + ' style="display:none">' + esc(def.label) + '</label>';
          }).join('') +
          '<div class="spacer"></div>' +
          '<div class="field"><label>' + t('Required APK version') + '</label><input id="apkReq" style="width:100px" value="' + esc(cfg.apkRequired) + '"></div>' +
          '<div class="field"><label>' + t('Serving receipt') + '</label><select id="srvRec"><option value="optional"' + (cfg.serveReceipt !== 'required' ? ' selected' : '') + '>' + t('Optional') + '</option><option value="required"' + (cfg.serveReceipt === 'required' ? ' selected' : '') + '>' + t('Compulsory') + '</option></select></div>' +
          '<div class="field"><label>' + t('Waking proof') + '</label><select id="wakeRec"><option value="photo"' + (cfg.wakeReceipt !== 'photo_or_note' ? ' selected' : '') + '>' + t('Photo only') + '</option><option value="photo_or_note"' + (cfg.wakeReceipt === 'photo_or_note' ? ' selected' : '') + '>' + t('Photo or typed note') + '</option></select></div>' +
          '<button class="btn" data-action="dashSettingsSave">' + t('Save') + '</button></div>' +
          wdSection(wd) + '</div>'
        : '';

      v.innerHTML =
        '<h1 class="page-title">' + t('Settings & Data') + '</h1>' +
        '<p class="page-sub">' + t('The rules everyone works by, and every eraser in one place. Performance and all reports recalculate instantly after any erase. Everything here is audit-logged.') + '</p>' +
        rulesPanel +
        '<div id="filingCheck"></div>' +

        '<div class="panel"><h2>' + svg('upload') + 'Uploaded Excel files</h2>' +
        '<p class="note">Every upload is saved with its exact date &amp; time, label and who uploaded it. Erasing one removes its rows and the credits it created; the month\'s office numbers fall back to the latest remaining upload.</p>' +
        '<div class="tablewrap"><table><thead><tr><th>When</th><th>Month</th><th>Week</th><th>Label</th><th>By</th><th>Rows</th><th></th></tr></thead><tbody>' + upRows + '</tbody></table></div>' +
        '<div class="row" style="margin-top:10px"><button class="danger" data-action="exErase">Erase ALL Excel data</button>' +
        '<span class="note">removes every upload, all office numbers and file statuses - agents and BDO live work stay</span></div></div>' +

        /*
         * ERASING IS ONE JOB, SO IT IS ONE PANEL.
         *
         * "One BDO - inspect & erase" and "Erase BDO data - tick members or take
         * everyone" were two panels doing the same thing at two scales, each
         * carrying its own paragraph of the same warning: everything attributed
         * to him goes and his performance reads zero afterwards. It is said once
         * now, with one officer above and several below it.
         *
         * The button that loaded one officer's data said data-action="bdLoad",
         * which the Team screen's month picker also says. onClick answered the
         * Team one first, looked for a #bdMonth field this screen does not have,
         * and threw - so "Load his data" did nothing at all. It has its own name.
         */
        '<div class="panel"><h2>' + svg('alert') + 'Erasing a BDO&rsquo;s work</h2>' +
        '<p class="note">Everything attributed to him goes: agent marks including the ones the uploaded file gave (and their proof photos), typed reports, won\'t-return marks, pipeline forms, shortages and his saved base. His performance reads ZERO afterwards. The office month totals stay until you erase the uploads above.</p>' +
        '<div><h3 class="sec-sub">One officer &mdash; look before you erase</h3>' +
        '<div class="row"><div class="field"><label>BDO</label><select id="bdSel"><option value="">pick...</option>' +
        members.map(function (m) { return '<option value="' + esc(m.username) + '">' + esc(m.name) + ' (' + esc(m.username) + ')</option>'; }).join('') +
        '</select></div><button class="ghost" data-action="bdInspect">Load his data</button></div>' +
        '<div id="bdBox" style="margin-top:10px"></div></div>' +
        '<div class="sec"><h3 class="sec-sub">Several at once</h3>' +
        '<div class="row" style="margin-bottom:8px">' + (memChecks || '<span class="note">no members</span>') + '</div>' +
        '<div class="row"><div class="field"><label>Scope</label><select id="mScope"><option value="month">This month only</option><option value="all">Everything (all months)</option></select></div>' +
        '<button class="danger" data-action="mEraseSel">Erase ticked members</button>' +
        '<button class="danger" data-action="mEraseAll">Erase ALL BDO data at once</button></div></div></div>';
      filingCheckLoad();
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }

  /* WHERE IS EVERY BDO'S WORK FILED? Answers "he served agents but the app says
   * zero" with evidence instead of guesswork: what each officer holds in the
   * open month, what he holds in the months either side, and any row whose own
   * timestamp disagrees with the month it sits in. */
  function filingCheckLoad() {
    var box = elById('filingCheck'); if (!box) return;
    api('filing_check', { silent: true }).then(function (d) {
      var months = {};
      (d.perBdo || []).forEach(function (b) { Object.keys(b.months).forEach(function (m) { months[m] = 1; }); });
      var cols = Object.keys(months).sort();
      var rows = (d.perBdo || []).map(function (b) {
        return '<tr><td><b>' + esc(b.name) + '</b></td>' +
          cols.map(function (m) {
            var n = b.months[m] || 0;
            var here = m === d.month;
            return '<td' + (here ? ' style="font-weight:800"' : '') + '>' +
              (n ? (here ? '<span class="pill ok">' + n + '</span>' : '<span class="pill dim">' + n + '</span>') : '<span class="note">0</span>') + '</td>';
          }).join('') + '</tr>';
      }).join('') || '<tr><td colspan="' + (cols.length + 1) + '" class="note">' + t('No BDO serving credits in the last few months.') + '</td></tr>';

      box.innerHTML =
        '<div class="panel"' + (d.misfiled ? ' style="border-color:var(--bad)"' : '') + '>' +
        '<h2>' + svg('cal') + t('Where each BDO\'s work is filed') +
        (d.misfiled ? ' <span class="pill bad">' + d.misfiled + ' ' + t('in the wrong month') + '</span>'
                    : ' <span class="pill ok">' + t('all correctly filed') + '</span>') + '</h2>' +
        '<p class="note">' + t('Serving credits per BDO per month. The bold column is the open month. A BDO who worked before the month rolled over can have his taps sitting in the previous column - the repair moves them by their own timestamp.') + '</p>' +
        '<div class="tablewrap"><table><thead><tr><th>BDO</th>' +
        cols.map(function (m) { return '<th>' + esc(m) + (m === d.month ? ' &bull;' : '') + '</th>'; }).join('') +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
        (d.misfiled
          ? '<div class="tablewrap" style="margin-top:8px"><table><thead><tr><th>BDO</th><th>' + t('Filed under') + '</th><th>' + t('Actually done in') + '</th><th>' + t('Rows') + '</th></tr></thead><tbody>' +
            (d.misfiledBy || []).map(function (r) {
              return '<tr><td>' + esc(r.bdo) + '</td><td><span class="pill bad">' + esc(r.month) + '</span></td>' +
                '<td><span class="pill ok">' + esc(r.real_month) + '</span></td><td><b>' + r.n + '</b></td></tr>';
            }).join('') + '</tbody></table></div>'
          : '') +
        '<div class="row" style="margin-top:10px;align-items:center">' +
        '<button class="btn" data-action="filingRepair">' + svg('rotate') + ' ' + t('Re-file work by its own timestamp') + '</button>' +
        (d.lastRepair ? '<span class="note">' + t('Last run') + ': ' + esc(d.lastRepair) + '</span>' : '') +
        '</div></div>';
    }).catch(function () { box.innerHTML = ''; });
  }
  /*
   * WORKING DAYS - and why this had to come back.
   *
   * working_days_save has been live on the server all along, and every MISS mark
   * on every report-day grid is decided by it. The panel that used to set it was
   * removed in an earlier release: the endpoint, the per-officer column and the
   * office-wide setting all survived, but nothing rendered #wdGlobal or #wdBdo
   * any more, so the office had been stuck on the Mon-Sat default with no way to
   * say otherwise - and no error to show for it.
   *
   * It reads as a grid now rather than one officer at a time, because the real
   * question is "who works Sundays", and that is a column, not a form.
   */
  var WD_NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function wdSection(wd) {
    if (!wd) return '';
    var glob = String(wd.globalWorkingDays || '1,2,3,4,5,6').split(',');
    function row(label, key, days, note) {
      var tds = '';
      for (var d = 1; d <= 7; d++) {
        var on = days.indexOf(String(d)) >= 0;
        tds += '<td><label class="tgl' + (on ? ' on' : '') + '" style="cursor:pointer">' +
          '<input type="checkbox" class="wdD" value="' + d + '"' + (on ? ' checked' : '') + ' style="display:none">' +
          WD_NAMES[d] + '</label></td>';
      }
      return '<tr class="wdRow" data-bdo="' + esc(key) + '"><td><b>' + esc(label) + '</b>' +
        (note ? '<div class="note">' + note + '</div>' : '') + '</td>' + tds + '</tr>';
    }
    var rows = row(t('Everyone'), '', glob, t('the office week'));
    (wd.bdos || []).forEach(function (b) {
      rows += row(b.name, b.username, (b.workingDays || []).map(String), '');
    });
    return '<div class="sec"><h3 class="sec-sub">' + t('Working days') + '</h3>' +
      '<p class="note">' + t('A working day with no report is a MISS on his report-day grid. An officer whose row matches the office week follows it - change the office week and he changes with it.') + '</p>' +
      '<div class="tablewrap"><table><tbody>' + rows + '</tbody></table></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn" data-action="wdSave">' + t('Save working days') + '</button></div></div>';
  }

  /* one confirm pattern for every big eraser: type ERASE to proceed */
  function dmConfirm(title, note, action, attrs) {
    var extra = '';
    Object.keys(attrs || {}).forEach(function (k) { extra += ' data-' + k + '="' + esc(String(attrs[k])) + '"'; });
    openModal('<h2>' + svg('alert') + ' ' + title + '</h2>' +
      '<p class="note">' + note + ' This cannot be undone.</p>' +
      '<div class="field"><label>Type <b>ERASE</b> to confirm</label><input id="dmWord" autocomplete="off"></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">Cancel</button>' +
      '<button class="danger" data-action="' + action + '"' + extra + '>Erase now</button></div>');
  }
  function dmWordOk() {
    var w = elById('dmWord');
    if (!w || w.value.trim().toUpperCase() !== 'ERASE') { toast('Type ERASE to confirm', 'warn'); return false; }
    return true;
  }

  /* ---------------- admin: users + permissions ---------------- */
  function viewAdmin(v) {
    Promise.all([api('admin_meta'), api('admin_perms'), api('admin_users'), api('admin_audit'), api('me')]).then(function (r) {
      var meta = r[0], matrix = r[1], users = r[2], audit = r[3], me = r[4];
      state._roles = meta.roles.map(function (x) { return x.name; });
      state._permMatrix = matrix;
      if (!matrix[state._permRole]) state._permRole = state._roles.filter(function (x) { return x !== 'superadmin'; })[0] || 'om';

      var roleOpts = state._roles.map(function (rr) { return '<option value="' + esc(rr) + '">' + esc(roleLabel(rr)) + '</option>'; }).join('');
      var userRows = users.map(function (u) {
        var prot = u.role === 'superadmin';
        var acts = prot ? '<span class="note">protected</span>'
          : '<button class="ghost mini" data-action="uReset" data-id="' + u.id + '" data-name="' + esc(u.username) + '">Set password</button> ' +
            '<button class="ghost mini" data-action="uToggle" data-id="' + u.id + '" data-active="' + (Number(u.active) ? '0' : '1') + '">' + (Number(u.active) ? 'Disable' : 'Enable') + '</button> ' +
            '<button class="danger mini" data-action="uDelete" data-id="' + u.id + '" data-name="' + esc(u.username) + '">Delete</button>';
        var roleSel = prot ? '<span class="pill fire">Super Admin</span>'
          : '<select data-change="uRole" data-id="' + u.id + '">' + state._roles.map(function (rr) {
              return '<option value="' + esc(rr) + '"' + (rr === u.role ? ' selected' : '') + '>' + esc(roleLabel(rr)) + '</option>';
            }).join('') + '</select>';
        var specSel = prot ? '-'
          : '<select data-change="uSpec" data-id="' + u.id + '">' +
            '<option value=""' + (!u.specialty ? ' selected' : '') + '>General</option>' +
            '<option value="activeness"' + (u.specialty === 'activeness' ? ' selected' : '') + '>Activeness (wake + recruit only)</option></select>';
        return '<tr><td>' + esc(u.username) + '</td><td>' + esc(u.name) + '</td><td>' + roleSel + '</td><td>' + specSel + '</td><td>' + esc(u.station || '-') + '</td>' +
          '<td>' + (Number(u.active) ? '<span class="pill ok">Active</span>' : '<span class="pill bad">Disabled</span>') + '</td>' +
          /* the three actions side by side - stacked, they made every row three buttons tall */
          '<td style="white-space:nowrap">' + acts + '</td></tr>';
      }).join('');

      var auditRows = (audit || []).slice(0, 40).map(function (a) {
        return '<tr><td>' + esc((a.at || '').slice(0, 16)) + '</td><td>' + esc(a.who || 'system') + '</td><td>' + esc(a.action) + '</td><td>' + esc(a.detail || '') + '</td></tr>';
      }).join('') || '<tr><td colspan="4" class="note">No activity yet.</td></tr>';

      /*
       * 2FA: LOUD WHEN IT IS OFF, A FOOTNOTE WHEN IT IS ON.
       *
       * Off, it is the most important thing on the screen and it stays a panel at
       * the top. On, it is a settled fact that was taking a whole panel above the
       * member list to say so - it drops to one line at the foot of the page, and
       * the field for turning it off (which should be hard to reach by accident)
       * opens on demand.
       */
      var twofaPanel = '', twofaFoot = '';
      if (state.user.role === 'superadmin') {
        if (me.user.totp_on) {
          twofaFoot =
            '<p class="note" style="margin-top:4px">' + svg('lock') +
            ' Two-step verification is <span class="pill ok">ON</span> for <b>' + esc(state.user.username) +
            '</b> - signing in needs your password plus the 6-digit code from your authenticator app. ' +
            '<button class="ghost mini" data-action="reveal" data-target="tfOffBox">Turn it off</button></p>' +
            '<div class="panel" id="tfOffBox" hidden>' +
            '<div class="row"><div class="field"><label>Current 6-digit code</label><input id="tfOff" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000"></div>' +
            '<button class="danger" data-action="totpDisable">Turn off 2FA</button></div></div>';
        } else {
          twofaPanel =
            '<div class="panel" style="border-color:var(--bad)"><h2>' + svg('lock') + 'Two-step verification is OFF</h2>' +
            '<p class="note">Protect this account: with 2FA on, signing in needs your password <b>plus</b> a 6-digit code from <b>Google Authenticator</b> (or any authenticator app). If you ever lose the phone, another super admin - or phpMyAdmin (clear <code>users.totp_secret</code>) - can rescue you.</p>' +
            '<button class="btn" data-action="totpSetup">' + svg('lock') + ' Enable 2FA</button></div>';
        }
      }
      v.innerHTML =
        '<h1 class="page-title">Admin</h1><p class="page-sub">Members, roles, access control and activity.</p>' +
        twofaPanel +
        '<div class="panel"><h2>' + svg('users') + 'Members <span class="pill dim">' + users.length + '</span></h2>' +
        /* five fields sat open above the table everyone comes here to read; a new
         * member is added once in a while, so the form waits until it is asked for */
        '<button class="ghost" id="nuOpen" data-action="reveal" data-target="nuForm">+ Add member</button>' +
        '<div class="row" id="nuForm" hidden style="margin:10px 0 14px">' +
        '<div class="field"><label>Username</label><input id="nuUser" placeholder="e.g. amina"></div>' +
        '<div class="field"><label>Full name</label><input id="nuName" placeholder="Amina Said"></div>' +
        '<div class="field"><label>Role</label><select id="nuRole">' + roleOpts + '</select></div>' +
        '<div class="field"><label>Station</label><input id="nuStation" placeholder="Arusha"></div>' +
        '<div class="field"><label>Password</label><input id="nuPass" placeholder="min 8 chars"></div>' +
        '<button class="btn" data-action="uAdd">Add member</button></div>' +
        '<div class="tablewrap"><table><thead><tr><th>Username</th><th>Name</th><th>Role</th><th>Specialty</th><th>Station</th><th>Status</th><th>Actions</th></tr></thead><tbody>' + userRows + '</tbody></table></div></div>' +
        '<div class="panel"><h2>' + svg('lock') + 'Access Control</h2>' +
        '<p class="note" style="margin-bottom:12px">Pick a role, then switch on what it can <b>View</b>, <b>Edit</b> or <b>Delete</b> per module. Super Admin always has everything.</p>' +
        '<div class="role-chips" id="roleChips"></div>' +
        '<div id="permRows"></div>' +
        '<div class="row" style="margin-top:14px"><button class="ghost" data-action="roleAdd">+ New role</button><div class="spacer"></div>' +
        '<button class="btn" data-action="permSave">Save permissions</button></div></div>' +
        '<div class="panel"><h2>' + svg('cal') + 'Recent Activity</h2><div class="tablewrap"><table><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead><tbody>' + auditRows + '</tbody></table></div></div>' +
        twofaFoot;
      drawPermEditor();
    }).catch(function (e) { v.innerHTML = errBox(e); });
  }
  function drawPermEditor() {
    var chips = elById('roleChips'), rowsEl = elById('permRows');
    if (!chips || !rowsEl) return;
    var roles = state._roles.filter(function (r) { return r !== 'superadmin'; });
    chips.innerHTML = roles.map(function (r) {
      return '<button class="role-chip' + (r === state._permRole ? ' active' : '') + '" data-action="permRole" data-r="' + esc(r) + '">' + esc(roleLabel(r)) + '</button>';
    }).join('');
    var m = state._permMatrix[state._permRole] || {};
    /* Tabs whose visibility is decided by role have no cell on the server - the
     * save skips modules it does not know - so a toggle for them would look
     * saved and change nothing. They are left out. */
    rowsEl.innerHTML = PERM_MODULES.map(function (mod) {
      var p = m[mod.key] || { v: false, e: false, d: false };
      function tgl(lvl, label, extra) {
        return '<button class="tgl' + (p[lvl] ? ' on' : '') + (extra || '') + '" data-action="permTgl" data-mod="' + mod.key + '" data-lvl="' + lvl + '">' + label + '</button>';
      }
      return '<div class="perm-row"><span class="perm-ic">' + svg(mod.icon) + '</span>' +
        '<span class="perm-name">' + esc(mod.label) + '</span>' +
        '<div class="perm-toggles">' + tgl('v', 'View') + tgl('e', 'Edit') + tgl('d', 'Delete', ' del') + '</div></div>';
    }).join('');
  }
  function permSave() {
    api('admin_perms_save', { body: { matrix: state._permMatrix } })
      .then(function () { toast('Permissions saved', 'ok'); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function roleAddModal() {
    openModal('<h2>New role</h2><p class="note">Lowercase letters and numbers, e.g. <b>teamleader</b>. Assign its permissions after creating.</p>' +
      '<div class="field"><label>Role name</label><input id="nrName" placeholder="teamleader"></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">Cancel</button>' +
      '<button class="btn" data-action="roleAddGo">Create role</button></div>');
  }
  function roleAddGo() {
    api('admin_role_add', { body: { name: elById('nrName').value } })
      .then(function (d) { closeModal(); toast('Role "' + d.name + '" created', 'ok'); state._permRole = d.name; renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function uAdd() {
    api('admin_user_add', { body: { username: elById('nuUser').value.trim(), name: elById('nuName').value.trim(), role: elById('nuRole').value, station: elById('nuStation').value.trim(), password: elById('nuPass').value } })
      .then(function () { toast('Member added', 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function uPatch(id, fields) {
    api('admin_user_update', { body: Object.assign({ id: Number(id) }, fields) })
      .then(function () { toast('Member updated', 'ok'); renderTab(); })
      .catch(function (e) { toast(e.message, 'err'); });
  }
  function uReset(id, name) {
    openModal('<h2>Set password for ' + esc(name) + '</h2>' +
      '<div class="field"><label>New password (min 6)</label><input id="rpNew" type="text" placeholder="give them this password"></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">Cancel</button>' +
      '<button class="btn" data-action="uResetGo" data-id="' + id + '">Set password</button></div>');
  }
  function uDelete(id, name) {
    openModal('<h2>Delete ' + esc(name) + '?</h2><p class="note">This cannot be undone.</p>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">Cancel</button>' +
      '<button class="danger" data-action="uDeleteGo" data-id="' + id + '">Delete member</button></div>');
  }

  /* ---------------- modal ---------------- */
  function openModal(html) {
    closeModal();
    var box = document.createElement('div');
    box.className = 'modalback'; box.id = 'modalback';
    box.innerHTML = '<div class="modalbox" role="dialog" aria-modal="true">' + html + '</div>';
    box.addEventListener('click', function (e) { if (e.target === box) closeModal(); });
    document.body.appendChild(box);

    /* A DIALOG NEEDS A NAME. It announced itself as just "dialog" - true but
     * useless. Its own heading is the name, so point at that. */
    var dlg = box.querySelector('.modalbox');
    var head = dlg.querySelector('h2');
    if (head) {
      if (!head.id) head.id = 'dlgh_' + (++_lblSeq);
      dlg.setAttribute('aria-labelledby', head.id);
    }

    /* KEEP TAB INSIDE. Focus could walk straight out of an open dialog and
     * into the page behind it, where a keyboard user was then typing into a
     * screen he could not see. */
    box.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = dlg.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    var f0 = box.querySelector('input,select,button'); if (f0) f0.focus();
  }
  function closeModal() { var m = elById('modalback'); if (m) m.remove(); }

  /* ---------------- events ---------------- */
  /* Buttons that fire a request show their own spinner until the network
   * settles, so nobody taps twice wondering whether it registered. */
  var NO_SPIN = { mvFilter: 1, mvUnmark: 1, tab: 1, closeModal: 1, toggleTheme: 1, themePick: 1, palSet: 1, toggleLang: 1,
                  togglePw: 1, backToLogin: 1, agentClear: 1, flClear: 1,
                  baseBand: 1, kpiMark: 1, reveal: 1, dlTab: 1, dlMode: 1,
                  dlTillWhen: 1, dlTillAll: 1, dlTill: 1 };
  /*
   * TAP, THEN CONFIRM. The first tap arms the chip and turns it into
   * 'Confirm?'; the second, within four seconds, does the work. A KPI mark is
   * money at the end of the month and a phone lives in a pocket, so no credit
   * is ever one accidental tap away. It disarms itself so a chip left armed
   * does not sit there waiting to fire at the next brush of a thumb.
   */
  function armThenDo(node, go) {
    if (node.getAttribute('data-armed')) {
      node.removeAttribute('data-armed'); node.classList.remove('arm');
      go();
      return;
    }
    node.setAttribute('data-armed', '1'); node.setAttribute('data-label', node.innerHTML);
    node.classList.add('arm'); node.innerHTML = t('Confirm?');
    setTimeout(function () {
      if (node.getAttribute('data-armed')) {
        node.removeAttribute('data-armed'); node.classList.remove('arm');
        node.innerHTML = node.getAttribute('data-label');
      }
    }, 4000);
  }
  function spinWhileBusy(node) {
    if (!node || node.tagName !== 'BUTTON' || node.classList.contains('loading')) return;
    var before = netCount;
    setTimeout(function () {
      if (netCount <= before) return;      /* no request started - nothing to show */
      node.classList.add('loading');
      var stop = setInterval(function () {
        if (netCount > before) return;
        clearInterval(stop);
        node.classList.remove('loading');
      }, 120);
      setTimeout(function () { clearInterval(stop); node.classList.remove('loading'); }, 20000);
    }, 0);
  }
  function onClick(e) {
    var node = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!node) return;
    var a = node.getAttribute('data-action');
    if (!NO_SPIN[a]) spinWhileBusy(node);
    if (a === 'tab') {
      var toTab = node.getAttribute('data-tab');
      /* fresh visit to the agent list starts clean - a stale search/filter left
       * in the box after navigating away confused people */
      if (toTab !== state.tab) {
        state._agentSearch = ''; state._agentField = ''; state.agentPage = 1;
        state._fserved = state._fvisit = state._fapk = state._factive = state._fband = state._faccel = '';
      }
      closeModal();   /* harmless if none is open; shuts the More sheet */
      /* a link may aim at a screen inside a group - 'Work on my flags' means
       * Performance opened on Flags, not Performance opened on whatever was
       * last used */
      var toSub = node.getAttribute('data-sub');
      if (toSub) { state._sub = state._sub || {}; state._sub[toTab] = toSub; }
      state.tab = toTab; renderShell(); return;
    }
    if (a === 'subTab') {
      state._sub = state._sub || {};
      state._sub[state.tab] = node.getAttribute('data-s');
      renderTab();
      return;
    }
    /* MY VISITS: the filter repaints the list he is already looking at, so it
     * must not go back to the server - the answer is already in hand. */
    if (a === 'mvFilter') {
      state._mvFilter = node.getAttribute('data-v') || 'all';
      var mvb = elById('mvBox');
      if (mvb && state._mv) { mvb.innerHTML = myVisitsHtml(state._mv); myVisitsRewire(); }
      return;
    }
    if (a === 'moreNav') { moreNavSheet(); return; }
    if (a === 'upKind') { state._upKind = node.getAttribute('data-k'); renderTab(); return; }
    if (a === 'upClear') { var ur = elById('upResult'); if (ur) ur.innerHTML = ''; return; }
    /* PROGRESSIVE DISCLOSURE, written once for the whole app: a button that
     * reveals the form it belongs to and then gets out of the way. A five-field
     * add form does not need to sit open above the table people came to read. */
    if (a === 'reveal') {
      var rTgt = elById(node.getAttribute('data-target'));
      if (rTgt) {
        rTgt.hidden = false;
        var rF1 = rTgt.querySelector('input,select,textarea');
        if (rF1) rF1.focus();
      }
      node.hidden = true; return;
    }
    if (a === 'toggleTheme') { toggleTheme(); themePicker(); return; }
    if (a === 'themePick') { themePicker(); return; }
    if (a === 'palSet') { setPalette(node.getAttribute('data-p')); renderShell(); themePicker(); return; }
    if (a === 'toggleLang') { toggleLang(); return; }
    if (a === 'logout') { doLogout(); return; }
    if (a === 'backToLogin') { renderLogin(); return; }
    if (a === 'totpSetup') { api('totp_setup').then(totpSetupModal).catch(function (e2) { toast(e2.message, 'err'); }); return; }
    if (a === 'totpEnable') {
      api('totp_enable', { body: { code: elById('tfCode').value.trim() } })
        .then(function () { closeModal(); toast('2FA is ON - next sign-in will ask for your code', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'totpDisable') {
      api('totp_disable', { body: { code: elById('tfOff').value.trim() } })
        .then(function () { toast('2FA turned off', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'pwd') { pwdModal(); return; }
    if (a === 'pwdSave') { pwdSave(); return; }
    if (a === 'awardPartner') { partnerAwardModal(node.getAttribute('data-id'), node.getAttribute('data-name'), node.getAttribute('data-loc')); return; }
    if (a === 'awardGo') { partnerAwardGo(node.getAttribute('data-id')); return; }
    if (a === 'closeModal') { closeModal(); return; }
    if (a === 'dashLoad') { state.month = elById('dashMonth').value; renderTab(); return; }
    if (a === 'liveLoad') { liveTodayLoad(); return; }
    if (a === 'baseBand') { state._baseBand = node.getAttribute('data-b'); renderTab(); return; }
    if (a === 'accelClaim') { armThenDo(node, function () { accelClaim(node); }); return; }
    if (a === 'accelUnclaim') {
      api('accel_unclaim', { body: { agentId: node.getAttribute('data-id') } }).then(function () {
        toast(t('Tick removed'), 'ok');
        renderTab();
      }).catch(function (e) { toast(e.message, 'err'); });
      return;
    }
    if (a === 'accelToggle') {
      var openIt = node.getAttribute('data-open') === '1';
      api('accel_claims_toggle', { body: { open: openIt ? '1' : '0' } }).then(function (r) {
        state.accelOpen = !!r.open;
        toast(r.open ? t('Ticking is open - every BDO can mark finished agents') : t('Ticking is closed'), 'ok');
        renderTab();
      }).catch(function (e) { toast(e.message, 'err'); });
      return;
    }
    if (a === 'raceList') {
      state._raceList = node.getAttribute('data-v');
      var rb = elById('raceBox');
      if (rb && state._race) rb.innerHTML = accelRaceHtml(state._race);
      return;
    }
    if (a === 'fboxToggle') {
      state._fboxOpen = !state._fboxOpen;
      var fbx = node.closest('.fbox');
      if (fbx) fbx.classList.toggle('open', !!state._fboxOpen);
      node.setAttribute('aria-expanded', state._fboxOpen ? 'true' : 'false');
      return;
    }
    if (a === 'fuTab') { state._fuTab = node.getAttribute('data-t'); var fb = elById('fuBox'); if (fb && state._fu) fb.innerHTML = followupHtml(state._fu); return; }
    if (a === 'baseScope') { state._baseNew = node.getAttribute('data-v'); renderTab(); return; }
    if (a === 'baseClear') {
      state._baseBand = ''; state._baseKpi = ''; state._baseSearch = '';
      state._baseServed = ''; state._baseLoc = ''; state._baseBranch = ''; state._baseField = '';
      state._baseAccel = '';
      renderTab(); return;
    }
    if (a === 'myFlagTab') { state._myFlagKpi = node.getAttribute('data-kpi'); renderTab(); return; }
    if (a === 'brSave') { brSave(); return; }
    if (a === 'filingRepair') {
      api('filing_repair', { body: {} })
        .then(function (d) { toast(d.note || t('Re-filing done'), 'ok'); renderTab(); })
        .catch(function (e) { toast(e.message, 'err'); });
      return;
    }
    if (a === 'bdOpen') { state._bdOpen = node.getAttribute('data-bdo'); renderTab(); return; }
    if (a === 'bdBack') { state._bdOpen = null; renderTab(); return; }
    if (a === 'bdLoad') { state._bdMonth = elById('bdMonth').value; state._bdOpen = null; renderTab(); return; }
    if (a === 'heNsGo') { heNsGo(); return; }
    if (a === 'heNsBand') {
      var hmn = elById('heMin'), hmx = elById('heMax');
      if (hmn) hmn.value = node.getAttribute('data-min') || '';
      if (hmx) hmx.value = node.getAttribute('data-max') || '';
      return;
    }
    if (a === 'repOverall') { state._repMonth = dlMonth(); agentReportDownload(''); return; }
    if (a === 'repOne') { state._repMonth = dlMonth(); agentReportDownload(elById('repBdo') ? elById('repBdo').value : ''); return; }
    if (a === 'repAll') { state._repMonth = dlMonth(); reportAll(); return; }
    if (a === 'brLoad') { branchLoad(); return; }
    if (a === 'baseDiag') { baseDiagLoad(); return; }
    if (a === 'orSave') { officerRulesSave(node.getAttribute('data-bdo')); return; }
    if (a === 'bdList') { bdoListXls(node.getAttribute('data-w')); return; }
    if (a === 'kcSave') { kpiSetupSave(); return; }
    if (a === 'kcTest') { kpiTest(); return; }
    if (a === 'kxAdd') { kpiAddCustom(); return; }
    if (a === 'kxDel') { kpiDelCustom(parseInt(node.getAttribute('data-i'), 10)); return; }
    if (a === 'flLoad') { state._flagsMonth = elById('flMonth').value; renderTab(); return; }
    if (a === 'flClear') {
      ['flSearch','flBdo','flKpi','flStatus'].forEach(function (id) { var el = elById(id); if (el) el.value = ''; });
      flApply(); return;
    }
    if (a === 'flClearAll') { flagsClearAsk(''); return; }
    if (a === 'flClearOne') { flagsClearAsk(node.getAttribute('data-bdo') || ''); return; }
    if (a === 'flClearGo') { flagsClearGo(node.getAttribute('data-bdo') || ''); return; }
    if (a === 'liveWinAll' || a === 'liveWinMorning' || a === 'liveWinAfternoon' || a === 'liveWinEvening') {
      var win = a === 'liveWinAll' ? ['00:00', '23:59']
              : a === 'liveWinMorning' ? ['06:00', '12:00']
              : a === 'liveWinAfternoon' ? ['12:00', '17:00']
              : ['17:00', '23:59'];
      if (elById('liveFrom')) elById('liveFrom').value = win[0];
      if (elById('liveTo')) elById('liveTo').value = win[1];
      liveTodayLoad();
      return;
    }
    if (a === 'agentClear') { state._agentSearch = ''; state.agentPage = 1; var si = elById('agentSearch'); if (si) si.value = ''; agentsBodyLoad(); return; }
    if (a === 'prevPage') { state.agentPage = Math.max(1, (state.agentPage || 1) - 1); agentsBodyLoad(); return; }
    if (a === 'nextPage') { state.agentPage = (state.agentPage || 1) + 1; agentsBodyLoad(); return; }
    if (a === 'kpiMark') {
      armThenDo(node, function () {
        kpiMark(node.getAttribute('data-id'), node.getAttribute('data-kpi'), node.getAttribute('data-name'), node);
      });
      return;
    }
    /* The visit he ticks off My Visits goes through the same gate as the chip
     * on the agent list, because it is the same credit. */
    if (a === 'mvMark') {
      armThenDo(node, function () {
        mvMark(node.getAttribute('data-id'), node.getAttribute('data-name'));
      });
      return;
    }
    /* No arming on the cross: it IS the correction, and a confirm on the
     * undo of a confirm is a door with two locks on the way out. */
    if (a === 'mvUnmark') { mvUnmark(node.getAttribute('data-id'), node.getAttribute('data-name')); return; }
    if (a === 'kpiUnmark') { kpiUnmark(node.getAttribute('data-id'), node.getAttribute('data-kpi'), node); return; }
    if (a === 'locConfirm') {
      var lv2 = elById('locInput').value.trim();
      if (!lv2) { toast(t('Type the physical location'), 'warn'); return; }
      if (node.getAttribute('data-req') && !state._serveProof) { toast(t('Attach the serving receipt photo - the OM has made it compulsory'), 'warn'); return; }
      var n2 = state._locNode, sp = state._serveProof; state._serveProof = '';
      closeModal();
      kpiMark(node.getAttribute('data-id'), node.getAttribute('data-kpi'), node.getAttribute('data-name'), n2, lv2, sp, '', true);
      return;
    }
    if (a === 'proofConfirm') {
      var pNoteV = (elById('proofNote') ? elById('proofNote').value.trim() : '');
      var pLocV = (elById('proofLoc') ? elById('proofLoc').value.trim() : '');
      if (!state._proofData && pNoteV.length < 10) { toast(t('Take the receipt photo first'), 'warn'); return; }
      if (!pLocV) { toast(t('Confirm his physical location (for the follow-up)'), 'warn'); return; }
      var n3 = state._locNode, pd = state._proofData; state._proofData = ''; closeModal();
      kpiMark(node.getAttribute('data-id'), 'active', node.getAttribute('data-name'), n3, pLocV, pd, pNoteV);
      return;
    }
    if (a === 'viewProof') {
      /* The old viewer hid a failed image and left a blank black box, so a
       * missing or unreadable photo looked identical to a slow one. Now it says
       * what actually happened - the server's own reason - and offers the raw
       * link so the photo can be opened or saved directly. */
      var pNote = node.getAttribute('data-note') || '';
      var purl = 'api.php?action=wake_proof&agent=' + encodeURIComponent(node.getAttribute('data-id')) +
                 '&kpi=' + encodeURIComponent(node.getAttribute('data-kpi') || 'active') +
                 '&month=' + encodeURIComponent(state.month || state.openMonth || curMonth());
      openModal('<h2>' + svg('eye') + ' ' + t('Receipt proof') + ' &mdash; ' + esc(node.getAttribute('data-name') || '') + '</h2>' +
        (pNote ? '<p class="note" style="border:1px dashed var(--line);border-radius:10px;padding:10px">&ldquo;' + esc(pNote) + '&rdquo;</p>' : '') +
        '<div id="proofBox" style="margin-top:8px;min-height:60px"><span class="note">' + t('Loading the photo...') + '</span></div>' +
        '<div class="row" style="justify-content:space-between;margin-top:12px">' +
        '<a class="note" id="proofLink" href="' + purl + '" target="_blank" rel="noopener">' + t('Open the photo in a new tab') + '</a>' +
        '<button class="ghost" data-action="closeModal">' + t('Close') + '</button></div>' +
        /*
         * THE RULING GOES WHERE THE PHOTO IS.
         *
         * A receipt was demanded, stored and then believed - nobody ever said
         * whether it showed anything. The verdict belongs on the same screen as
         * the evidence, while the OM is actually looking at it; a separate
         * review queue is a queue nobody opens.
         */
        '<div style="border-top:1px solid var(--line);margin-top:12px;padding-top:10px">' +
        '<input id="pvNote" placeholder="' + t('What is wrong with it? (needed to reject)') + '" maxlength="255" style="width:100%">' +
        '<div class="row" style="gap:8px;margin-top:8px">' +
        '<button class="btn mini" data-action="pvOk" data-id="' + node.getAttribute('data-id') + '" data-kpi="' + (node.getAttribute('data-kpi') || 'active') + '">' + t('Receipt is good') + '</button>' +
        '<button class="ghost mini" data-action="pvFake" data-id="' + node.getAttribute('data-id') + '" data-kpi="' + (node.getAttribute('data-kpi') || 'active') + '">' + t('Reject as false - take the credit back') + '</button>' +
        '</div></div>');
      (function (url) {
        var box = elById('proofBox');
        var img = new Image();
        img.onload = function () {
          box.innerHTML = '';
          img.style.maxWidth = '100%'; img.style.borderRadius = '12px';
          box.appendChild(img);
        };
        img.onerror = function () {
          /* ask the same URL again as JSON so the server can explain itself */
          fetch(url, { credentials: 'same-origin', headers: { 'X-Requested-With': 'imani' } })
            .then(function (r) { return r.text().then(function (txt) { return { s: r.status, t: txt }; }); })
            .then(function (res) {
              var why = '';
              try { why = (JSON.parse(res.t) || {}).error || ''; } catch (e) { why = ''; }
              box.innerHTML = '<div class="err">' + esc(why || (t('The photo could not be loaded') + ' (HTTP ' + res.s + ')')) + '</div>' +
                '<p class="note">' + t('The mark is still valid - only the picture is missing. Ask the BDO to re-attach it, or open the link below.') + '</p>';
            })
            .catch(function () {
              box.innerHTML = '<div class="err">' + esc(t('The photo could not be loaded')) + '</div>';
            });
        };
        img.src = url;
      })(purl);
      return;
    }
    if (a === 'recruit') { recruitModal(); return; }
    if (a === 'recruitSave') { recruitSave(); return; }
    if (a === 'rrDownload') { rrDownload(); return; }
    if (a === 'wontReturn') {
      if (node.getAttribute('data-marked')) {
        api('wont_return_toggle', { body: { agentId: Number(node.getAttribute('data-id')) } })
          .then(function () { toast(t('Removed from the won\'t-return list'), 'ok'); if (state.tab === 'agents') agentsBodyLoad(); else renderTab(); })
          .catch(function (e2) { toast(e2.message, 'err'); });
        return;
      }
      openModal('<h2>' + svg('alert') + ' ' + esc(node.getAttribute('data-name')) + '</h2>' +
        '<p class="note">' + t('Only mark this if you CONTACTED the agent and he CONFIRMED he will not return to work. He goes on the deletion-discussion list the OM can download.') + '</p>' +
        '<div class="field"><label>' + t('Note (what did he say?)') + '</label><input id="wrNote" maxlength="255" placeholder="' + esc(t('e.g. moved to Dodoma, sold the POS')) + '"></div>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
        '<button class="danger" data-action="wrGo" data-id="' + node.getAttribute('data-id') + '">' + t('Mark won\'t return') + '</button></div>');
      return;
    }
    if (a === 'wrGo') {
      api('wont_return_toggle', { body: { agentId: Number(node.getAttribute('data-id')), note: elById('wrNote').value.trim() } })
        .then(function () { closeModal(); toast(t('Marked - on the deletion-discussion list'), 'ok'); if (state.tab === 'agents') agentsBodyLoad(); else renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'pipeAdd') {
      /* first question: is this agent ALREADY recruited, or is it a form to submit? */
      openModal('<h2>' + svg('users') + ' ' + t('New agent - which one?') + '</h2>' +
        '<p class="note">' + t('Pick what you have in front of you.') + '</p>' +
        '<button class="btn" data-action="recruit" style="width:100%;margin-bottom:10px">' + t('Agent recruited ALREADY') + '<br><small style="font-weight:600">' + t('type name, acc, branch, phone, location - done') + '</small></button>' +
        '<button class="ghost" data-action="pipeFormNew" style="width:100%">' + t('Form of agent TO BE SUBMITTED') + '<br><small style="font-weight:600">' + t('follows the stages: audit, approval, POS, acc') + '</small></button>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">' + t('Cancel') + '</button></div>');
      return;
    }
    if (a === 'pipeFormNew') {
      openModal('<h2>' + svg('users') + ' ' + t('New agent form (stage 1)') + '</h2>' +
        '<p class="note">' + t('The form is submitted at the branch and held by the BANK CHAMPION. It moves: audit -> approved -> paid & POS -> acc + location (becomes a real agent, counted in your Activeness).') + '</p>' +
        '<div class="field"><label>Agent name</label><input id="ppName"></div>' +
        '<div class="field"><label>Branch</label>' + branchPicker('ppBranch') + '</div>' +
        '<div class="field"><label>Bank champion (holds the form)</label><input id="ppChamp"></div>' +
        '<div class="field"><label>Phone (optional)</label><input id="ppPhone" inputmode="tel"></div>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
        '<button class="btn" data-action="pipeAddGo">' + t('Save form') + '</button></div>');
      return;
    }
    if (a === 'pipeAddGo') {
      api('recruit_pipe_add', { body: { name: elById('ppName').value.trim(), branch: elById('ppBranch').value.trim(), champion: elById('ppChamp').value.trim(), phone: elById('ppPhone').value.trim() } })
        .then(function () { closeModal(); toast(t('Form saved - stage 1'), 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'pipeNext') {
      var pStage = Number(node.getAttribute('data-stage'));
      if (pStage === 4) {
        openModal('<h2>' + svg('check') + ' ' + t('Finish: make him a real agent') + '</h2>' +
          '<p class="note">' + esc(node.getAttribute('data-name')) + ' - ' + t('paid and POS assigned. Fill his acc number and physical location; he becomes ACTIVE and counts in your Activeness.') + '</p>' +
          '<div class="field"><label>Acc number</label><input id="ppAcc"></div>' +
          '<div class="field"><label>Physical location</label><input id="ppLoc"></div>' +
          '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
          '<button class="btn" data-action="pipeFinish" data-id="' + node.getAttribute('data-id') + '">' + t('Create agent') + '</button></div>');
        return;
      }
      api('recruit_pipe_advance', { body: { id: Number(node.getAttribute('data-id')) } })
        .then(function (d) { toast(t('Moved to stage') + ' ' + d.stage, 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'pipeFinish') {
      api('recruit_pipe_advance', { body: { id: Number(node.getAttribute('data-id')), acc: elById('ppAcc').value.trim(), location: elById('ppLoc').value.trim() } })
        .then(function () { closeModal(); toast(t('Agent created - counted in your Activeness'), 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'pipeDownload') { pipeDownload(); return; }
    if (a === 'wrDownload') { wrDownload(); return; }
    if (a === 'unservedUpload') { unservedUpload(); return; }
    if (a === 'crdbSave') { crdbSave(); return; }
    if (a === 'locBdo') { state._locBdo = node.getAttribute('data-v'); state._locQ = ''; locLoad(state._locBdo); return; }
    if (a === 'locF') {
      state._locF = node.getAttribute('data-v');
      document.querySelectorAll('#locBox [data-action=locF]').forEach(function (c) { c.classList.toggle('active', c === node); });
      locFilter(); return;
    }
    if (a === 'locQuick') { locQuickSave(node.getAttribute('data-id')); return; }
    if (a === 'crdbMonth') { state._crdbMonth = node.getAttribute('data-v'); crdbLoad(state._crdbMonth); return; }
    if (a === 'crdbTab') { state._crdbTab = node.getAttribute('data-v'); state._crdbQ = ''; crdbPaint(); return; }
    if (a === 'dlTab') {
      state._dlTab = node.getAttribute('data-v');
      /* the panel below is repainted, so the chips must move with it */
      Array.prototype.forEach.call(document.querySelectorAll('[data-action="dlTab"]'), function (b) {
        b.classList.toggle('active', b.getAttribute('data-v') === state._dlTab);
      });
      dlPaint(); return;
    }
    if (a === 'dlMode') { state._dlMode = node.getAttribute('data-v'); state._dlCols = dlCols(); state._dlW = dlWeights(); dlPaint(); return; }
    if (a === 'dlPic') { dlPic(node.getAttribute('data-v')); return; }
    if (a === 'bkProofs') {
      var bkM = document.querySelector('select.bkMonth');
      toast(t('The archive is being built - the download starts when it is ready. Big folders take a minute.'), 'ok');
      dlDirect('api.php?action=backup_proofs' + (bkM && bkM.value ? '&month=' + encodeURIComponent(bkM.value) : ''),
               'imani-receipt-photos.zip');
      return;
    }
    if (a === 'bkDb') {
      if (!window.confirm(t('This copy carries every password and authenticator secret in the company. Keep it somewhere private, and never on a shared computer. Take it?'))) return;
      toast(t('The copy is being written - the download starts when it is ready.'), 'ok');
      dlDirect('api.php?action=backup_db', 'imani-database.sql');
      return;
    }
    if (a === 'dlTill') { dlTill(node.getAttribute('data-v')); return; }
    if (a === 'dlTillWhen') { state._dlTillWhen = node.getAttribute('data-v'); dlPaint(); return; }
    if (a === 'dlTillAll') {
      var tAll = node.getAttribute('data-v') === '1';
      state._dlTillOff = {};
      if (!tAll) (((state._dlTills || {}).tills) || []).forEach(function (o) { state._dlTillOff[o.pos] = true; });
      dlTillPickPaint();
      return;
    }
    if (a === 'dlGo') {
      var dlI = dlItem(node.getAttribute('data-k'));
      if (!dlI) return;
      var dlP = { month: dlMonth() }, dlRow = node.closest ? node.closest('.dl-row') : null;
      if (dlRow) {
        var dlB = dlRow.querySelector('.dlBdo'); if (dlB) dlP.bdo = dlB.value;
        var dlS = dlRow.querySelector('.dlSweep'); if (dlS) dlP.sweep = dlS.value;
        var dlD = dlRow.querySelector('.dlDate'); if (dlD) dlP.date = dlD.value;
        var dlX = dlRow.querySelector('.dlSel'); if (dlX) dlP.sel = dlX.value;
      }
      dlI.run(dlP);
      return;
    }
    if (a === 'crdbTillEdit') { crdbTillModal(node.getAttribute('data-v')); return; }
    if (a === 'crdbTillSave') { crdbTillSave(node.getAttribute('data-v'), false); return; }
    if (a === 'crdbTillRemove') { crdbTillSave(node.getAttribute('data-v'), true); return; }
    if (a === 'crdbErase') {
      var cm = node.getAttribute('data-v');
      if (!window.confirm(t('Remove every CRDB day of') + ' ' + monthText(cm) + '? ' + t('Upload the files again to bring it back.'))) return;
      api('crdb_erase', { body: { month: cm } }).then(function () { state._crdbMonth = ''; toast(t('Removed'), 'ok'); crdbLoad(''); })
        .catch(function (e) { toast(e.message, 'err'); });
      return;
    }
    if (a === 'unservedMonth') { state._unsMonth = node.getAttribute('data-v'); unservedLoad(state._unsMonth); return; }
    if (a === 'unservedErase') {
      var um = node.getAttribute('data-v');
      if (!window.confirm(t('Remove the unserved list for') + ' ' + monthText(um) + '? ' + t('Every BDO stops seeing it.'))) return;
      api('unserved_erase', { body: { month: um } }).then(function () { state._unsMonth = ''; toast(t('Removed'), 'ok'); unservedLoad(''); })
        .catch(function (e) { toast(e.message, 'err'); });
      return;
    }
    if (a === 'setLoc') { setLocModal(node.getAttribute('data-id'), node.getAttribute('data-name'), node.getAttribute('data-loc')); return; }
    if (a === 'setLocGo') { api('agent_location_set', { body: { agentId: Number(node.getAttribute('data-id')), location: elById('locInput').value } }).then(function (r) { closeModal(); toast(r.changed ? t('Location saved') : t('No change - that is already the location'), 'ok'); if (r.changed) renderTab(); }).catch(function (e2) { toast(e2.message, 'err'); }); return; }
    if (a === 'togglePw') { var pi = elById(node.getAttribute('data-for')); if (pi) pi.type = pi.type === 'password' ? 'text' : 'password'; return; }
    if (a === 'drSave') { drSave(); return; }
    if (a === 'shortage') { shortageModal(); return; }
    if (a === 'shortageSave') { shortageSave(); return; }
    if (a === 'msgSend') { msgSend(); return; }
    if (a === 'msgEdit') {
      openModal('<h2>' + svg('mail') + ' Edit message</h2>' +
        '<div class="field"><label>Message</label><input id="msgEditBody" maxlength="500" value="' + esc(node.getAttribute('data-body') || '') + '"></div>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">Cancel</button>' +
        '<button class="btn" data-action="msgEditGo" data-id="' + node.getAttribute('data-id') + '">Save</button></div>');
      return;
    }
    if (a === 'msgEditGo') {
      api('message_update', { body: { id: Number(node.getAttribute('data-id')), body: elById('msgEditBody').value } })
        .then(function () { closeModal(); toast('Message updated', 'ok'); msgMgrLoad(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'msgDel') {
      openModal('<h2>' + svg('alert') + ' Delete message?</h2>' +
        '<p class="note">Members will no longer see it.</p>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">Cancel</button>' +
        '<button class="danger" data-action="msgDelGo" data-id="' + node.getAttribute('data-id') + '">Delete</button></div>');
      return;
    }
    if (a === 'msgDelGo') {
      api('message_delete', { body: { id: Number(node.getAttribute('data-id')) } })
        .then(function () { closeModal(); toast('Message deleted', 'ok'); msgMgrLoad(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'bdInspect') { bdInspectLoad(); return; }
    if (a === 'shortApprove') {
      api('shortage_approve', { body: { id: Number(node.getAttribute('data-id')) } })
        .then(function () { toast('Shortage approved - top management can now see it', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'routeOk' || a === 'routeNo') {
      api('route_plan_review', { body: { id: Number(node.getAttribute('data-id')), approve: a === 'routeOk' ? 1 : 0 } })
        .then(function (d) { toast('Route ' + d.status, 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'routeAssign') {
      api('route_assign', { body: { bdo: elById('raBdo').value, plan: elById('raPlan').value.trim() } })
        .then(function () { toast('Route assigned', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'placeAdd') {
      var np = elById('newPlace') ? elById('newPlace').value.trim() : '';
      if (!np) { toast(t('Type the place name'), 'warn'); return; }
      api('place_save', { body: { place: np } })
        .then(function () { toast(t('Place saved'), 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'routeSave') {
      api('route_plan_save', { body: { plan: elById('rpPlan').value.trim() } })
        .then(function () { toast(t('Route plan sent - waiting for your team leader'), 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'msgReply') {
      openModal('<h2>' + svg('mail') + ' ' + t('Reply to') + ' ' + esc(node.getAttribute('data-from')) + '</h2>' +
        '<p class="note" style="border:1px dashed var(--line);border-radius:10px;padding:8px">&ldquo;' + esc(node.getAttribute('data-body') || '') + '&rdquo;</p>' +
        '<div class="field"><label>' + t('Your reply') + '</label><input id="mrBody" maxlength="500"></div>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">' + t('Cancel') + '</button>' +
        '<button class="btn" data-action="msgReplyGo" data-id="' + node.getAttribute('data-id') + '">' + t('Send reply') + '</button></div>');
      return;
    }
    if (a === 'msgReplyGo') {
      api('message_reply', { body: { id: Number(node.getAttribute('data-id')), body: elById('mrBody').value.trim() } })
        .then(function () { closeModal(); toast(t('Reply sent'), 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'msgDismiss') {
      api('message_dismiss', { body: { id: Number(node.getAttribute('data-id')) } })
        .then(function () { toast(t('Message removed from your inbox'), 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'fbSend') {
      api('feedback_send', { body: { body: elById('fbBody').value.trim() } })
        .then(function () { elById('fbBody').value = ''; toast(t('Sent to your team leader and the OM'), 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'upRename') {
      openModal('<h2>' + svg('upload') + ' Rename upload</h2>' +
        '<div class="field"><label>Label</label><input id="upNewLabel" maxlength="160" value="' + esc(node.getAttribute('data-label') || '') + '"></div>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">Cancel</button>' +
        '<button class="btn" data-action="upRenameGo" data-id="' + node.getAttribute('data-id') + '">Save</button></div>');
      return;
    }
    if (a === 'upRenameGo') {
      api('upload_label', { body: { id: Number(node.getAttribute('data-id')), label: elById('upNewLabel').value.trim() } })
        .then(function () { closeModal(); toast('Upload renamed', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'upErase') {
      dmConfirm('Erase this upload?', '"' + esc(node.getAttribute('data-label') || '') + '" - its rows and the credits it created are removed; the month\'s office numbers fall back to the latest remaining upload.', 'upEraseGo', { id: node.getAttribute('data-id') });
      return;
    }
    if (a === 'upEraseGo') {
      if (!dmWordOk()) return;
      api('upload_erase', { body: { id: Number(node.getAttribute('data-id')) } })
        .then(function (d) { closeModal(); toast('Upload erased: ' + d.deleted.services + ' rows, ' + d.deleted.marks + ' credits', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'exErase') {
      dmConfirm('Erase ALL Excel data?', 'Every upload, every office number and every file status disappears everywhere. Agents and BDO live work stay.', 'exEraseGo', {});
      return;
    }
    if (a === 'exEraseGo') {
      if (!dmWordOk()) return;
      api('excel_erase_all', { body: {} })
        .then(function (d) { closeModal(); toast('Excel data erased: ' + d.deleted.services + ' rows, ' + d.deleted.marks + ' credits, ' + d.deleted.uploads + ' uploads', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'mEraseSel') {
      var mSel = Array.prototype.slice.call(document.querySelectorAll('.mSel:checked')).map(function (c) { return c.value; });
      if (!mSel.length) { toast('Tick at least one member', 'warn'); return; }
      dmConfirm('Erase ' + mSel.length + ' member(s)?', mSel.join(', ') + ' - scope: ' + (elById('mScope').value === 'all' ? 'EVERYTHING' : 'this month') + '.', 'mEraseGo', { bdos: mSel.join(','), scope: elById('mScope').value });
      return;
    }
    if (a === 'mEraseAll') {
      dmConfirm('Erase ALL BDO data at once?', 'Every member\'s filled work goes - scope: ' + (elById('mScope').value === 'all' ? 'EVERYTHING' : 'this month') + '.', 'mEraseGo', { bdos: 'ALL', scope: elById('mScope').value });
      return;
    }
    if (a === 'mEraseGo') {
      if (!dmWordOk()) return;
      api('bdo_data_erase', { body: { bdos: node.getAttribute('data-bdos').split(','), scope: node.getAttribute('data-scope') } })
        .then(function (d) { closeModal(); toast('Erased ' + d.bdos.length + ' member(s): ' + d.deleted.marks + ' marks, ' + d.deleted.reports + ' reports', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'bdDelReport') {
      api('daily_report_delete', { body: { id: Number(node.getAttribute('data-id')) } })
        .then(function () { toast('Report deleted - the day reads as missed again', 'ok'); bdInspectLoad(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'bdErase') {
      var ebdo = node.getAttribute('data-bdo'), escope = node.getAttribute('data-scope');
      openModal('<h2>' + svg('alert') + ' Erase ' + esc(ebdo) + '\'s data?</h2>' +
        '<p class="note">' + (escope === 'all'
          ? 'EVERYTHING he ever filled will be deleted: agent marks, daily reports, won\'t-return marks, pipeline forms, shortages. Proof photos are removed too. This cannot be undone.'
          : 'Everything he filled THIS MONTH will be deleted: agent marks, daily reports, won\'t-return marks, pipeline forms, shortages. Agents he waked go back to INACTIVE. This cannot be undone.') + '</p>' +
        '<div class="field"><label>Type his username (<b>' + esc(ebdo) + '</b>) to confirm</label><input id="bdConfirm" autocomplete="off"></div>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="ghost" data-action="closeModal">Cancel</button>' +
        '<button class="danger" data-action="bdEraseGo" data-bdo="' + esc(ebdo) + '" data-scope="' + esc(escope) + '">Erase ' + (escope === 'all' ? 'EVERYTHING' : 'this month') + '</button></div>');
      return;
    }
    if (a === 'bdEraseGo') {
      if (elById('bdConfirm').value.trim().toLowerCase() !== node.getAttribute('data-bdo')) {
        toast('Type the username exactly to confirm', 'warn'); return;
      }
      api('bdo_data_erase', { body: { bdo: node.getAttribute('data-bdo'), scope: node.getAttribute('data-scope') } })
        .then(function (d) {
          closeModal();
          toast('Erased: ' + d.deleted.marks + ' marks, ' + d.deleted.reports + ' reports, ' + d.deleted.wontReturn + ' won\'t-return, ' + d.deleted.recruits + ' forms', 'ok');
          bdInspectLoad();
        })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
    if (a === 'wdSave') { wdSave(); return; }
    if (a === 'dashSettingsSave') { dashSettingsSave(); return; }
    if (a === 'swAnswer') { sweepAnswer(node.getAttribute('data-id'), node.getAttribute('data-o'), node.getAttribute('data-name')); return; }
    if (a === 'swRedo') { sweepRedo(node.getAttribute('data-id')); return; }
    if (a === 'swSave') { sweepSave(node.getAttribute('data-id')); return; }
    if (a === 'swCancel') { sweepCancel(); return; }
    if (a === 'swCreate') { sweepCreate(); return; }
    if (a === 'swClose') { sweepClose(node.getAttribute('data-id')); return; }
    if (a === 'fuelMonthLoad') { fuelMonthLoad(); return; }
    if (a === 'actRecruit') { actRecruit(); return; }
    if (a === 'actTab') { state._actTab = node.getAttribute('data-t'); elById('actBox').innerHTML = activenessHtml(state._act); return; }
    if (a === 'actWake') { actWake(node.getAttribute('data-id'), node.getAttribute('data-name')); return; }
    if (a === 'actGone') { actGone(node.getAttribute('data-id'), node.getAttribute('data-name')); return; }
    if (a === 'actGoneGo') { actGoneGo(node.getAttribute('data-id')); return; }
    if (a === 'actUndoGone') { actUndoGone(node.getAttribute('data-id')); return; }
    if (a === 'noticeCompose') { noticeCompose(); return; }
    if (a === 'noticeSave') { noticeSave(); return; }
    if (a === 'noticeClear') { noticeClear(); return; }
    if (a === 'pvOk') { proofVerdict(node.getAttribute('data-id'), node.getAttribute('data-kpi'), 'ok'); return; }
    if (a === 'pvFake') { proofVerdict(node.getAttribute('data-id'), node.getAttribute('data-kpi'), 'fake'); return; }
    if (a === 'btSave') { btSave(); return; }
    if (a === 'btSaveAll') { btSaveAll(false); return; }
    if (a === 'btSaveMissing') { btSaveAll(true); return; }
    if (a === 'doUpload') { doUpload(); return; }
    if (a === 'loadDemo') { loadDemo(); return; }
    if (a === 'tgLoad') { state.month = elById('tgMonth').value; renderTab(); return; }
    if (a === 'tgSave') { tgSave(); return; }
    if (a === 'commMonth') { state._commMonth = node.getAttribute('data-m'); renderTab(); return; }
    if (a === 'commStation') { commStation(node); return; }
    if (a === 'commUpload') { commUpload(); return; }
    if (a === 'commDemo') { commDemo(); return; }
    if (a === 'commCalc') { commCalc(); return; }
    if (a === 'monthOpen') { monthOpen(); return; }
    if (a === 'monthOpenGo') { monthOpenGo(); return; }
    if (a === 'monthClose') { monthClose(node.getAttribute('data-m')); return; }
    if (a === 'monthCloseGo') { monthCloseGo(node.getAttribute('data-m')); return; }
    if (a === 'permRole') { state._permRole = node.getAttribute('data-r'); drawPermEditor(); return; }
    if (a === 'permTgl') {
      var mod = node.getAttribute('data-mod'), lvl = node.getAttribute('data-lvl');
      var mm = state._permMatrix[state._permRole];
      if (!mm) { mm = {}; state._permMatrix[state._permRole] = mm; }
      if (!mm[mod]) mm[mod] = { v: false, e: false, d: false };
      mm[mod][lvl] = !mm[mod][lvl];
      if ((lvl === 'e' || lvl === 'd') && mm[mod][lvl]) mm[mod].v = true; // edit/delete imply view
      drawPermEditor(); return;
    }
    if (a === 'permSave') { permSave(); return; }
    if (a === 'roleAdd') { roleAddModal(); return; }
    if (a === 'roleAddGo') { roleAddGo(); return; }
    if (a === 'uAdd') { uAdd(); return; }
    if (a === 'uToggle') { uPatch(node.getAttribute('data-id'), { active: node.getAttribute('data-active') === '1' }); return; }
    if (a === 'uReset') { uReset(node.getAttribute('data-id'), node.getAttribute('data-name')); return; }
    if (a === 'uResetGo') { var pw = elById('rpNew').value; closeModal(); uPatch(node.getAttribute('data-id'), { password: pw }); return; }
    if (a === 'uDelete') { uDelete(node.getAttribute('data-id'), node.getAttribute('data-name')); return; }
    if (a === 'uDeleteGo') {
      closeModal();
      api('admin_user_delete', { body: { id: Number(node.getAttribute('data-id')) } })
        .then(function () { toast('Member deleted', 'ok'); renderTab(); })
        .catch(function (e2) { toast(e2.message, 'err'); });
      return;
    }
  }
  function onChange(e) {
    var n = e.target;
    /* ticking saved places rebuilds the route line (and the label highlight) */
    if (n && n.classList && n.classList.contains('rpPlace')) {
      var picked = Array.prototype.slice.call(document.querySelectorAll('.rpPlace:checked')).map(function (c) { return c.value; });
      var pl = elById('rpPlan');
      if (pl) pl.value = picked.join(' -> ');
      if (n.parentNode && n.parentNode.classList) n.parentNode.classList.toggle('active', n.checked);
      return;
    }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'crdbPick') { crdbPick(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'brPick') {
      branchAssign(n.getAttribute('data-branch'), n.value);
      return;
    }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'momxN') { state._momxMonths = Number(n.value) || 12; momxLoad(); return; }
    /* the Downloads window: one month for the tab, and the item picker */
    if (n && n.getAttribute && n.getAttribute('data-change') === 'dlMonth') {
      state._dlMonth = n.value; state._dlCard = null; state._dlTills = null; state._dlTillsKey = ''; dlPaint(); return;
    }
    if (n && n.classList && n.classList.contains('dlCol')) {
      state._dlCols = dlCols();
      if (n.parentNode && n.parentNode.classList) n.parentNode.classList.toggle('on', n.checked);
      return;
    }
    /* the tills are held by the ones switched OFF, so a till that turns up in
     * tomorrow's file is on the picture rather than quietly missing from it */
    if (n && n.getAttribute && n.getAttribute('data-change') === 'mvMonth') {
      state._mvMonth = n.value; state._mv = null; state._mvOrder = null; myVisitsLoad(); return;
    }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'dlTillNames') {
      state._dlTillNames = !!n.checked;
      if (n.parentNode && n.parentNode.classList) n.parentNode.classList.toggle('on', n.checked);
      return;
    }
    if (n && n.classList && n.classList.contains('dlTillCol')) {
      if (!state._dlTillOff) state._dlTillOff = {};
      if (n.checked) delete state._dlTillOff[n.value]; else state._dlTillOff[n.value] = true;
      if (n.parentNode && n.parentNode.classList) n.parentNode.classList.toggle('on', n.checked);
      /* only the count changes - redrawing the whole list would take the
       * keyboard's focus off the box the user has just ticked */
      var tc = elById('dlTillCount');
      if (tc) tc.textContent = tillCountText();
      return;
    }
    if (n && n.classList && n.classList.contains('dlW')) {
      state._dlWTouched = true; state._dlW = dlWeights();
      var dlN = elById('dlNote');
      if (dlN) dlN.innerHTML = dlPicsNote();
      return;
    }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'swPick') { sweepAdminLoad(n.value); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'uRole') { uPatch(n.getAttribute('data-id'), { role: n.value }); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'uSpec') { uPatch(n.getAttribute('data-id'), { specialty: n.value }); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'dashStation') {
      /* the region is a decision, not a page setting: store it so the agent
       * list, flags, live board, targets and commission all follow */
      state._dashStation = n.value;
      api('view_station_set', { body: { station: n.value } })
        .then(function () { toast(n.value ? (t('Now showing') + ' ' + n.value) : t('Now showing all stations'), 'ok'); renderTab(); })
        .catch(function (e) { toast(e.message, 'err'); renderTab(); });
      return;
    }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'tgStationPick') { state.tgStation = n.value; renderTab(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'baseKpi') { state._baseKpi = n.value; renderTab(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'baseServed') { state._baseServed = n.value; renderTab(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'baseLoc') { state._baseLoc = n.value; renderTab(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'baseBranch') { state._baseBranch = n.value; renderTab(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'baseField') { state._baseField = n.value; renderTab(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'baseSort') { state._baseSort = n.value; renderTab(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'baseAccel') { state._baseAccel = n.value; renderTab(); return; }
    if (n && n.getAttribute && n.getAttribute('data-change') === 'fuBdo') { state._fuBdo = n.value; followupLoad(); return; }
    if (n && n.getAttribute && ['agentField','fserved','fvisit','fapk','factive','fband','faccel'].indexOf(n.getAttribute('data-change')) >= 0) {
      state['_' + (n.getAttribute('data-change') === 'agentField' ? 'agentField' : n.getAttribute('data-change'))] = n.value;
      state.agentPage = 1; agentsBodyLoad(); return;
    }
    if (n && n.id === 'btBdo') { state._btBdo = n.value; renderTab(); return; }
    if (n && n.id === 'agentPer') { state.agentPer = Number(n.value); state.agentPage = 1; agentsBodyLoad(); return; }
    if (n && n.id && ['flBdo','flKpi','flStatus'].indexOf(n.id) >= 0) { flApply(); return; }
    if (n && n.classList && n.classList.contains('kpivis')) { var lbl = n.closest('label'); if (lbl) lbl.classList.toggle('on', n.checked); return; }
  }
  var _searchTimer = null;
  function onInput(e) {
    if (e.target && e.target.classList && e.target.classList.contains('bt-w')) { btUpdateSum(); return; }
    if (e.target && e.target.classList && e.target.classList.contains('tg-w')) { tgUpdateSum(); return; }
    if (e.target && ['flSearch','flBdo','flKpi','flStatus'].indexOf(e.target.id) >= 0) { flApply(); return; }
    if (e.target && e.target.id === 'agentSearch') {
      /* live search from the first letter, tight debounce for speed */
      clearTimeout(_searchTimer);
      var val = e.target.value.trim();
      _searchTimer = setTimeout(function () {
        state._agentSearch = val; state.agentPage = 1; agentsBodyLoad();
      }, 150);
    }
  }
  function onSubmit(e) {
    if (e.target && e.target.id === 'loginForm') { e.preventDefault(); doLogin(); }
    if (e.target && e.target.id === 'twofaForm') { e.preventDefault(); do2fa(); }
  }
  function onKeydown(e) {
    if (e.key === 'Escape') closeModal();
    /* Enter in an agent-location box saves it (v2.1) */
    if (e.key === 'Enter' && e.target && e.target.id && /^lq\d+$/.test(e.target.id)) { e.preventDefault(); locQuickSave(e.target.id.slice(2)); }
  }

  document.addEventListener('click', onClick);
  document.addEventListener('change', onChange);
  document.addEventListener('input', onInput);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onKeydown);
  boot();

  /* PWA: installable on phones; the worker is network-first so users always
   * get the newest version while online - cache is only an offline fallback. */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* http or old browser - fine */ });
  }
})();
