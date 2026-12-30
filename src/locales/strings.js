/**
 * All app text, in Hindi AND English at the same place (no language switch),
 * the same way the Login screen shows "कृपया अपनी प्रोफाइल चुनें / Select Profile".
 *
 *  - bi(hi, en)    -> "हिंदी / English"      labels, buttons, titles (one line)
 *  - biMsg(hi, en) -> "हिंदी\nEnglish"       messages, toasts, alerts, errors
 *
 * To correct a translation, edit it here.
 */

export const bi = (hi, en) => `${hi} / ${en}`
export const biMsg = (hi, en) => `${hi}\n${en}`

/* ----------------------------- user types ----------------------------- */

export const USER_TYPE_TEXT = {
  CARPENTER: { hi: 'कारपेंटर', en: 'Carpenter' },
  ARCHITECT: { hi: 'आर्किटेक्ट', en: 'Architect' },
  DEALER: { hi: 'डीलर', en: 'Dealer' },
}

/** "कारपेंटर / Carpenter" for a user (or user_type string). */
export const typeLabel = userOrType => {
  const type = typeof userOrType === 'string' ? userOrType : userOrType && userOrType.user_type
  const t = USER_TYPE_TEXT[type]
  if (t) return bi(t.hi, t.en)
  return (userOrType && userOrType.type_label) || ''
}

/* ------------------------------- screens ------------------------------- */

export const T = {
  // common
  appName: 'गर्वित परिवार / Garvit Parivar',
  cancel: bi('रद्द करें', 'Cancel'),
  comingSoon: biMsg('जल्द आ रहा है', 'Coming soon'),
  comingSoonTitle: bi('जल्द आ रहा है', 'Coming Soon'),
  select: bi('चुनें', 'Select'),
  search: bi('खोजें...', 'Search...'),
  noResults: bi('कोई परिणाम नहीं', 'No results'),

  // network / generic (app side)
  noInternet: biMsg(
    'कनेक्ट नहीं हो सका। कृपया अपना इंटरनेट कनेक्शन जांचें।',
    'Unable to connect. Please check your internet connection.',
  ),
  sessionExpired: biMsg('सत्र समाप्त हो गया। कृपया फिर से लॉगिन करें।', 'Session expired. Please login again.'),
  somethingWrong: biMsg('कुछ गलत हो गया, कृपया फिर से प्रयास करें!', 'Something went wrong, please try again!'),
  serverError: status =>
    biMsg(
      `सर्वर त्रुटि (${status})। कृपया बाद में प्रयास करें।`,
      `Server error (${status}). Please try again later.`,
    ),

  // login
  accountCreated: biMsg('खाता सफलतापूर्वक बन गया।', 'Account created successfully.'),
  loginSuccess: biMsg('लॉगिन सफल रहा।', 'Login successful.'),

  // OTP popup
  // hi already ends in "लॉगिन" (Login screen profiles), e.g. "कारपेंटर लॉगिन / Carpenter Login"
  loginTitle: (hi, en) => bi(hi, `${en} Login`),
  enterMobileTitle: bi('अपना मोबाइल नंबर दर्ज करें', 'Enter your mobile number'),
  enterMobileHint: biMsg(
    'आपके नंबर की पुष्टि के लिए हम एक OTP भेजेंगे।',
    'We will send you a one-time password (OTP) to verify your number.',
  ),
  mobileNumber: bi('मोबाइल नंबर', 'Mobile Number'),
  mobilePlaceholder: bi('10 अंकों का नंबर', '10-digit number'),
  invalidMobile: biMsg(
    'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।',
    'Please enter a valid 10-digit mobile number.',
  ),
  sendOtp: bi('OTP भेजें', 'Send OTP'),
  verifyOtpTitle: bi('OTP सत्यापित करें', 'Verify OTP'),
  otpSentTo: m => bi(`${m} पर OTP भेजा गया`, `OTP sent to ${m}`),
  change: bi('बदलें', 'Change'),
  otp: 'OTP',
  enterOtp: bi('OTP दर्ज करें', 'Enter OTP'),
  pleaseEnterOtp: biMsg('कृपया OTP दर्ज करें।', 'Please enter the OTP.'),
  verifyLogin: bi('सत्यापित करें और लॉगिन करें', 'Verify & Login'),
  resendIn: s => bi(`${s} सेकंड में OTP दोबारा भेजें`, `Resend OTP in ${s}s`),
  resendOtp: bi('OTP दोबारा भेजें', 'Resend OTP'),
  alreadyRegistered: bi('पहले से पंजीकृत', 'Already Registered'),
  loginAs: type => {
    const t = USER_TYPE_TEXT[type] || { hi: type, en: type }
    return bi(`${t.hi} लॉगिन`, `Login as ${t.en}`)
  },

  // footer tabs (two lines: hi above en)
  tabs: {
    dashboard: { hi: 'डैशबोर्ड', en: 'Dashboard' },
    scan: { hi: 'स्कैन', en: 'Scan' },
    wallet: { hi: 'वॉलेट', en: 'Wallet' },
    profile: { hi: 'प्रोफ़ाइल', en: 'Profile' },
    coupons: { hi: 'कूपन', en: 'Coupons' },
    requests: { hi: 'अनुरोध', en: 'Requests' },
    coupon: { hi: 'कूपन', en: 'Coupon' },
    redeem: { hi: 'रिडीम', en: 'Redeem' },
  },

  // admin login popup
  adminLoginTitle: bi('एडमिन लॉगिन', 'Admin Login'),
  adminLoginHeading: bi('अपने खाते में लॉगिन करें', 'Login to your account'),
  adminLoginHint: biMsg(
    'अपना ईमेल या मोबाइल नंबर और पासवर्ड दर्ज करें।',
    'Enter your email or mobile number and password.',
  ),
  emailOrMobile: bi('ईमेल या मोबाइल नंबर', 'Email or Mobile Number'),
  emailOrMobilePlaceholder: bi('ईमेल / मोबाइल', 'Email / Mobile'),
  password: bi('पासवर्ड', 'Password'),
  passwordPlaceholder: bi('अपना पासवर्ड', 'Your password'),
  showPassword: bi('दिखाएँ', 'Show'),
  hidePassword: bi('छिपाएँ', 'Hide'),
  login: bi('लॉगिन करें', 'Login'),
  enterEmailOrMobile: biMsg(
    'कृपया सही ईमेल या 10 अंकों का मोबाइल नंबर दर्ज करें।',
    'Please enter a valid email or 10-digit mobile number.',
  ),
  enterPassword: biMsg('कृपया अपना पासवर्ड दर्ज करें।', 'Please enter your password.'),

  // admin dashboard
  adminDashboard: bi('एडमिन डैशबोर्ड', 'Admin Dashboard'),
  stats: {
    totalUsers: { hi: 'कुल उपयोगकर्ता', en: 'Total Users' },
    todayScans: { hi: 'आज के स्कैन', en: "Today's Scan" },
    totalCommission: { hi: 'कुल कमीशन', en: 'Total Commission' },
    approvedRequests: { hi: 'स्वीकृत अनुरोध', en: 'Approved Requests' },
  },
  leaderboard: bi('लीडरबोर्ड', 'Leaderboard'),
  leaderboardEmpty: biMsg(
    'उपयोगकर्ताओं के कूपन स्कैन करने पर लीडरबोर्ड यहाँ दिखेगा।',
    'The leaderboard will appear once users start scanning coupons.',
  ),
  scansCount: n => bi(`${n} स्कैन`, `${n} scans`),
  viewAllUsers: bi('सभी उपयोगकर्ता देखें', 'View all users') + ' ›',
  loadFailed: biMsg('डेटा लोड नहीं हो सका। नीचे खींचकर फिर से प्रयास करें।', 'Could not load data. Pull down to try again.'),

  // admin user list
  userList: bi('उपयोगकर्ता सूची', 'User List'),
  searchUsers: bi('नाम, मोबाइल या शहर खोजें', 'Search name, mobile or city'),
  all: bi('सभी', 'All'),
  totalCount: n => bi(`कुल ${n}`, `${n} total`),
  noUsers: biMsg('कोई उपयोगकर्ता नहीं मिला।', 'No users found.'),
  noName: bi('नाम नहीं भरा', 'Name not added'),
  inactive: bi('निष्क्रिय', 'Inactive'),
  joined: bi('जुड़े', 'Joined'),
  back: bi('वापस', 'Back'),

  // admin coupons
  couponsTitle: bi('कूपन', 'Coupons'),
  generate: bi('बनाएँ', 'Generate'),
  allDealers: bi('सभी डीलर', 'All dealers'),
  dealer: bi('डीलर', 'Dealer'),
  selectDealer: bi('डीलर चुनें', 'Select dealer'),
  anyDate: bi('कोई भी तारीख', 'Any date'),
  clear: bi('हटाएँ', 'Clear'),
  done: bi('ठीक है', 'Done'),
  used: bi('उपयोग हुआ', 'Used'),
  unused: bi('उपयोग नहीं हुआ', 'Unused'),
  noCoupons: biMsg('कोई कूपन नहीं मिला।', 'No coupons found.'),
  usedBy: bi('उपयोगकर्ता', 'Used by'),
  generatedOn: bi('बनाया', 'Generated'),
  tapToEnlarge: bi('बड़ा देखने के लिए QR दबाएँ', 'Tap QR to enlarge'),
  scanHint: biMsg(
    'कारपेंटर / आर्किटेक्ट इस QR कोड को ऐप से स्कैन करें।',
    'Carpenter / Architect can scan this QR code in the app.',
  ),
  close: bi('बंद करें', 'Close'),

  // generate coupons
  generateCoupons: bi('कूपन बनाएँ', 'Generate Coupons'),
  codePrefix: bi('कोड प्रीफ़िक्स', 'Code Prefix'),
  codePrefixPlaceholder: bi('जैसे MC', 'e.g. MC'),
  codeFormat: code => bi(`कोड इस तरह बनेगा: ${code}`, `Codes will look like: ${code}`),
  couponType: bi('प्रकार', 'Type'),
  quantity: bi('संख्या', 'Qty'),
  amountEach: bi('राशि (₹ प्रति कूपन)', 'Amount (₹ each)'),
  totalCoupons: bi('कुल कूपन', 'Total coupons'),
  totalValue: bi('कुल राशि', 'Total value'),
  dealerRequired: biMsg('कृपया डीलर चुनें।', 'Please select a dealer.'),
  prefixRequired: biMsg(
    'कृपया 1 से 8 अक्षर या अंकों का कोड प्रीफ़िक्स दर्ज करें।',
    'Please enter a code prefix of 1 to 8 letters or numbers.',
  ),
  quantityRequired: biMsg('कृपया कूपन की संख्या दर्ज करें।', 'Please enter the number of coupons.'),
  amountRequired: type =>
    biMsg(`कृपया ${type} के लिए राशि दर्ज करें।`, `Please enter the amount for ${type}.`),
  maxCoupons: n =>
    biMsg(`एक बार में अधिकतम ${n} कूपन बना सकते हैं।`, `You can generate up to ${n} coupons at a time.`),
  generateConfirm: (n, dealer) =>
    biMsg(`${dealer} के लिए ${n} कूपन बनाएँ?`, `Generate ${n} coupons for ${dealer}?`),
  generatedRange: (first, last) => (first === last ? first : `${first} – ${last}`),

  // admin redeem requests (AdminRequests) and profile
  requestsTitle: bi('रिडीम अनुरोध', 'Redeem Requests'),
  searchRequests: bi('नाम, मोबाइल या UPI खोजें', 'Search name, mobile or UPI'),
  pendingSummary: (n, amount) => bi(`${n} लंबित · ${amount}`, `${n} pending · ${amount}`),
  filteredTotal: (n, amount) => bi(`${n} अनुरोध · ${amount}`, `${n} requests · ${amount}`),
  allUserTypes: bi('सभी', 'All'),
  approve: bi('स्वीकार करें', 'Approve'),
  reject: bi('अस्वीकार करें', 'Reject'),
  approveTitle: bi('अनुरोध स्वीकार करें', 'Approve Request'),
  rejectTitle: bi('अनुरोध अस्वीकार करें', 'Reject Request'),
  approveNote: biMsg(
    'पुष्टि करने से पहले ऊपर दिए UPI ID पर राशि भेज दें।',
    'Transfer the amount to the UPI ID above before approving.',
  ),
  rejectNote: biMsg(
    'अस्वीकार करने पर राशि उपयोगकर्ता के वॉलेट में वापस जुड़ जाएगी।',
    "On rejection the amount is added back to the user's wallet.",
  ),
  paymentRef: bi('भुगतान संदर्भ / UTR (वैकल्पिक)', 'Payment reference / UTR (optional)'),
  paymentRefPlaceholder: 'UTR / Txn ID',
  rejectReason: bi('अस्वीकार करने का कारण', 'Reason for rejection'),
  rejectReasonPlaceholder: bi('जैसे गलत UPI ID', 'e.g. Wrong UPI ID'),
  rejectReasonRequired: biMsg('कृपया अस्वीकार करने का कारण दर्ज करें।', 'Please enter the reason for rejection.'),
  processedBy: bi('द्वारा', 'By'),
  noRequests: biMsg('कोई अनुरोध नहीं मिला।', 'No requests found.'),
  noPendingRequests: biMsg('कोई लंबित अनुरोध नहीं है। 🎉', 'No pending requests. 🎉'),
  role: bi('भूमिका', 'Role'),
  name: bi('नाम', 'Name'),

  // dashboards
  dashboardTitle: type => {
    const t = USER_TYPE_TEXT[type] || { hi: '', en: '' }
    return bi(`${t.hi} डैशबोर्ड`, `${t.en} Dashboard`)
  },
  welcome: name => `${bi('स्वागत है', 'Welcome')}${name ? `, ${name}` : ''} 👋`,
  accountLine: (user, mobile) => {
    const t = USER_TYPE_TEXT[user.user_type] || { hi: '', en: user.type_label || '' }
    return `${bi(`${t.hi} खाता`, `${t.en} account`)} · +91 ${mobile}`
  },
  completeProfile: bi('कृपया अपनी प्रोफ़ाइल पूरी करें', 'Please complete your profile') + ' ›',
  account: bi('खाता', 'Account'),
  accountType: bi('खाते का प्रकार', 'Account type'),
  mobile: bi('मोबाइल', 'Mobile'),
  memberSince: bi('सदस्य बने', 'Member since'),
  lastLogin: bi('अंतिम लॉगिन', 'Last login'),
  quickActions: bi('त्वरित कार्य', 'Quick Actions'),

  // dashboard tiles: two lines (hi above en)
  tiles: {
    scanQr: { hi: 'QR स्कैन करें', en: 'Scan QR' },
    myPoints: { hi: 'मेरे पॉइंट्स', en: 'My Points' },
    rewards: { hi: 'इनाम', en: 'Rewards' },
    catalogue: { hi: 'उत्पाद सूची', en: 'Product Catalogue' },
    myProjects: { hi: 'मेरे प्रोजेक्ट', en: 'My Projects' },
    sampleRequest: { hi: 'सैंपल अनुरोध', en: 'Sample Request' },
    orders: { hi: 'ऑर्डर', en: 'Orders' },
    stock: { hi: 'स्टॉक', en: 'Stock' },
    myCarpenters: { hi: 'मेरे कारपेंटर', en: 'My Carpenters' },
  },

  // profile
  myProfile: bi('मेरी प्रोफ़ाइल', 'My Profile'),
  completeYourProfile: bi('अपनी प्रोफ़ाइल पूरी करें', 'Complete Your Profile'),
  yourName: bi('आपका नाम', 'Your Name'),
  firstLoginHint: biMsg(
    'स्वागत है! आगे बढ़ने के लिए कृपया अपना विवरण भरें।',
    'Welcome! Please fill in your details to continue.',
  ),
  changePhoto: bi('प्रोफ़ाइल फोटो बदलें', 'Change profile photo'),
  personalDetails: bi('व्यक्तिगत विवरण', 'Personal Details'),
  fullName: bi('पूरा नाम *', 'Full Name *'),
  enterFullName: bi('अपना पूरा नाम', 'Your full name'),
  email: bi('ईमेल', 'Email'),
  enterEmail: bi('अपना ईमेल', 'Your email'),
  address: bi('पता', 'Address'),
  addressPlaceholder: bi('मकान नं., गली, क्षेत्र', 'House no., street, area'),
  country: bi('देश', 'Country'),
  selectCountry: bi('देश चुनें', 'Select country'),
  state: bi('राज्य', 'State'),
  selectState: bi('राज्य चुनें', 'Select state'),
  selectCountryFirst: bi('पहले देश चुनें', 'Select a country first'),
  city: bi('शहर', 'City'),
  enterCity: bi('अपना शहर', 'Your city'),
  pinCode: bi('पिन कोड', 'PIN Code'),
  pinPlaceholder: bi('6 अंकों का पिन कोड', '6-digit PIN code'),
  zipCode: bi('ज़िप कोड', 'Zip Code'),
  saveContinue: bi('सेव करें और आगे बढ़ें', 'Save & Continue'),
  saveProfile: bi('प्रोफ़ाइल सेव करें', 'Save Profile'),
  logout: bi('लॉगआउट', 'Logout'),
  logoutConfirm: biMsg('क्या आप लॉगआउट करना चाहते हैं?', 'Are you sure you want to logout?'),
  profilePhoto: bi('प्रोफ़ाइल फोटो', 'Profile Photo'),
  choosePhotoMsg: biMsg('अपनी प्रोफ़ाइल के लिए फोटो चुनें', 'Choose a photo for your profile'),
  takePhoto: bi('फोटो लें', 'Take Photo'),
  chooseGallery: bi('गैलरी से चुनें', 'Choose from Gallery'),
  cameraError: biMsg('कैमरा या गैलरी नहीं खुल सकी।', 'Could not open the camera or gallery.'),
  cameraUnavailable: biMsg('इस डिवाइस पर कैमरा उपलब्ध नहीं है।', 'Camera is not available on this device.'),
  cameraPermission: biMsg(
    'फोटो लेने के लिए कृपया कैमरा की अनुमति दें।',
    'Please allow camera permission to take a photo.',
  ),
  cameraPermissionTitle: bi('कैमरा अनुमति', 'Camera Permission'),
  cameraPermissionMsg: biMsg(
    'प्रोफ़ाइल फोटो लेने के लिए ऐप को कैमरा चाहिए।',
    'The app needs the camera to take your profile photo.',
  ),
  allow: bi('अनुमति दें', 'Allow'),
  invalidPhotoType: biMsg(
    'केवल JPG, JPEG, GIF या PNG फोटो की अनुमति है।',
    'Only JPG, JPEG, GIF or PNG photos are allowed.',
  ),
  nameRequired: biMsg('कृपया अपना पूरा नाम दर्ज करें।', 'Please enter your full name.'),
  invalidEmail: biMsg('कृपया सही ईमेल पता दर्ज करें।', 'Please enter a valid email address.'),
  invalidPin: biMsg('कृपया 6 अंकों का सही पिन कोड दर्ज करें।', 'Please enter a valid 6-digit PIN code.'),
  invalidZip: biMsg('कृपया सही ज़िप कोड दर्ज करें।', 'Please enter a valid zip code.'),
  fixFields: biMsg('कृपया चिह्नित फ़ील्ड ठीक करें।', 'Please correct the highlighted fields.'),

  // scan QR (camera)
  scanQrTitle: bi('QR कोड स्कैन करें', 'Scan QR Code'),
  scanQrButton: bi('कूपन QR स्कैन करें', 'Scan Coupon QR'),
  scanQrButtonHint: bi('कूपन स्कैन करें और कमीशन पाएँ', 'Scan a coupon to earn commission'),
  pointCamera: biMsg('कूपन के QR कोड को फ्रेम के अंदर रखें', 'Keep the coupon QR code inside the frame'),
  checkingCoupon: bi('कूपन जांच रहे हैं...', 'Checking coupon...'),
  scanSuccess: bi('कूपन स्कैन हो गया!', 'Coupon scanned!'),
  scanFailed: bi('स्कैन नहीं हुआ', 'Scan failed'),
  alreadyScanned: bi('पहले ही स्कैन किया हुआ', 'Already scanned'),
  youEarned: bi('आपने कमाए', 'You earned'),
  couponCode: bi('कूपन कोड', 'Coupon code'),
  scannedOn: bi('स्कैन किया', 'Scanned'),
  scanAnother: bi('दूसरा स्कैन करें', 'Scan another'),
  viewMyScans: bi('मेरे स्कैन देखें', 'View my scans'),
  torch: bi('टॉर्च', 'Torch'),
  cameraScanPermission: biMsg(
    'QR कोड स्कैन करने के लिए कृपया कैमरा की अनुमति दें।',
    'Please allow camera permission to scan QR codes.',
  ),
  openSettings: bi('सेटिंग्स खोलें', 'Open Settings'),
  noCamera: biMsg('इस डिवाइस पर कैमरा उपलब्ध नहीं है।', 'No camera is available on this device.'),
  onlyScanners: biMsg(
    'केवल कारपेंटर और आर्किटेक्ट ही कूपन स्कैन कर सकते हैं।',
    'Only carpenters and architects can scan coupons.',
  ),
  amount: bi('राशि', 'Amount'),

  // scan list (Scan tab)
  scanTitle: bi('मेरे स्कैन', 'My Scans'),
  totalScans: bi('कुल स्कैन', 'Total scans'),
  totalEarned: bi('कुल कमीशन', 'Total commission'),
  noScans: biMsg(
    'अभी तक कोई कूपन स्कैन नहीं किया। कूपन QR स्कैन करके कमीशन पाएँ।',
    'No coupons scanned yet. Scan a coupon QR to earn commission.',
  ),
  noScansFiltered: biMsg('इस फ़िल्टर में कोई स्कैन नहीं मिला।', 'No scans found for this filter.'),
  scanNow: bi('स्कैन करें', 'Scan'),
  // carpenter / architect dashboard stats (ScanWalletDashboard) -{ hi, en } like T.tiles (Hindi above English)
  myStats: bi('मेरा सारांश', 'My Summary'),
  userStats: {
    totalScans: { hi: 'कुल स्कैन', en: 'Total Scans' },
    todayScans: { hi: 'आज के स्कैन', en: "Today's Scans" },
    walletBalance: { hi: 'वॉलेट बैलेंस', en: 'Wallet Balance' },
    totalEarned: { hi: 'कुल कमाई', en: 'Total Earned' },
  },
  todayEarnedSub: amount => `+${amount} आज / today`,
  inProcessSub: amount => `${amount} प्रक्रिया में / in process`,
  redeemedSub: amount => `${amount} रिडीम / redeemed`,
  viewAllSub: bi('सभी देखें', 'View all'),

  // dealer dashboard / coupons / redeem
  dealerStatsTitle: bi('कूपन और रिडीम', 'Coupons & Redeem'),
  dealerStats: {
    totalCoupons: { hi: 'कुल कूपन', en: 'Total Coupons' },
    scanned: { hi: 'स्कैन हुए', en: 'Scanned' },
    notScanned: { hi: 'स्कैन नहीं हुए', en: 'Not Scanned' },
    redeemedAmount: { hi: 'रिडीम राशि', en: 'Redeemed Amount' },
  },
  valueSub: amount => `${amount} मूल्य / value`,
  redeemersSub: n => `${n} उपयोगकर्ता / users`,
  scanned: bi('स्कैन हुआ', 'Scanned'),
  notScanned: bi('स्कैन नहीं हुआ', 'Not scanned'),
  dealerCouponsTitle: bi('मेरे कूपन', 'My Coupons'),
  searchCode: bi('कूपन कोड खोजें', 'Search coupon code'),
  scannedBy: bi('स्कैन किया', 'Scanned by'),
  noDealerCoupons: biMsg('कोई कूपन नहीं मिला।', 'No coupons found.'),
  couponsSummary: (n, amount) => bi(`${n} कूपन · ${amount}`, `${n} coupons · ${amount}`),
  dealerRedeemTitle: bi('रिडीम', 'Redeem'),
  searchRedeemers: bi('नाम या मोबाइल खोजें', 'Search name or mobile'),
  redeemersSummary: (users, scans, amount) =>
    bi(`${users} उपयोगकर्ता · ${scans} कूपन · ${amount}`, `${users} users · ${scans} coupons · ${amount}`),
  couponsCount: n => bi(`${n} कूपन`, `${n} coupons`),
  lastScan: bi('अंतिम स्कैन', 'Last scan'),
  noRedeemers: biMsg(
    'अभी तक किसी ने आपके कूपन रिडीम नहीं किए।',
    'No one has redeemed your coupons yet.',
  ),
  noRedeemersFiltered: biMsg('इस फ़िल्टर में कोई उपयोगकर्ता नहीं मिला।', 'No users found for this filter.'),
  redeemTransactions: bi('रिडीम लेन-देन', 'Redeem Transactions'),
  onlyDealers: biMsg('यह भाग केवल डीलर के लिए है।', 'This section is only for dealers.'),

  // wallet
  walletTitle: bi('वॉलेट', 'Wallet'),
  walletBalance: bi('वॉलेट बैलेंस', 'Wallet Balance'),
  walletBalanceHint: bi('रिडीम के लिए उपलब्ध', 'Available to redeem'),
  totalCommission: bi('कुल कमाई', 'Total earned'),
  redeemed: bi('रिडीम हुआ', 'Redeemed'),
  pendingAmount: bi('प्रक्रिया में', 'In process'),
  redeemButton: bi('रिडीम का अनुरोध करें', 'Request Redeem'),
  redeemNow: bi('रिडीम करें', 'Redeem'),
  redeemTitle: bi('राशि रिडीम करें', 'Redeem Amount'),
  redeemAmount: bi('रिडीम राशि', 'Redeem amount'),
  redeemNote: biMsg(
    'आपका अनुरोध एडमिन को भेजा जाएगा। स्वीकृति के बाद राशि आपके UPI ID पर भेज दी जाएगी।',
    'Your request will be sent to the admin. The amount will be transferred to your UPI ID after approval.',
  ),
  upiId: bi('UPI ID', 'UPI ID'),
  upiPlaceholder: 'name@bank / 9876543210@ybl',
  maxAmountHint: amount => bi(`अधिकतम ${amount}`, `Max ${amount}`),
  useMax: bi('पूरा', 'Max'),
  invalidRedeemAmount: biMsg('कृपया रिडीम के लिए सही राशि दर्ज करें।', 'Please enter a valid amount to redeem.'),
  minRedeemAmount: amount =>
    biMsg(`कम से कम ${amount} रिडीम कर सकते हैं।`, `Minimum redeem amount is ${amount}.`),
  amountTooHigh: biMsg(
    'राशि आपके वॉलेट बैलेंस से अधिक नहीं हो सकती।',
    'Amount cannot be more than your wallet balance.',
  ),
  invalidUpi: biMsg('कृपया सही UPI ID दर्ज करें (जैसे name@bank)।', 'Please enter a valid UPI ID (e.g. name@bank).'),
  paidTo: bi('UPI', 'UPI'),
  pendingRequestInfo: (amount, date) =>
    biMsg(
      `${amount} का रिडीम अनुरोध (${date}) एडमिन की स्वीकृति की प्रतीक्षा में है।`,
      `Your redeem request of ${amount} (${date}) is waiting for admin approval.`,
    ),
  noBalance: biMsg(
    'रिडीम के लिए कोई बैलेंस नहीं है। कूपन स्कैन करके कमीशन पाएँ।',
    'No balance to redeem. Scan coupons to earn commission.',
  ),
  redeemHistory: bi('रिडीम इतिहास', 'Redeem History'),
  requestedOn: bi('अनुरोध', 'Requested'),
  processedOn: bi('प्रोसेस हुआ', 'Processed'),
  remarks: bi('टिप्पणी', 'Remarks'),
  noRedeems: biMsg('अभी तक कोई रिडीम अनुरोध नहीं।', 'No redeem requests yet.'),
  noRedeemsFiltered: biMsg('इस फ़िल्टर में कोई अनुरोध नहीं मिला।', 'No requests found for this filter.'),
  onlyWalletUsers: biMsg(
    'वॉलेट केवल कारपेंटर और आर्किटेक्ट के लिए उपलब्ध है।',
    'Wallet is available only for carpenters and architects.',
  ),
  redeemStatus: {
    PENDING: bi('लंबित', 'Pending'),
    APPROVED: bi('स्वीकृत', 'Approved'),
    REJECTED: bi('अस्वीकृत', 'Rejected'),
  },
}

/** Dealer in dropdowns / coupon cards: "Name · 9876543210". */
export const dealerLabel = d => {
  const name = d && d.name ? d.name : T.noName
  return d && d.mobile ? `${name} · ${d.mobile}` : name
}

/* ------------------------- server message Hindi ------------------------- */
// The backend replies in English; these add the Hindi line above it.

const SERVER_HI = {
  'Please select a valid login type.': 'कृपया सही लॉगिन प्रकार चुनें।',
  'Please enter a valid 10-digit mobile number.': 'कृपया 10 अंकों का सही मोबाइल नंबर दर्ज करें।',
  'Your account is inactive. Please contact support.': 'आपका खाता निष्क्रिय है। कृपया सहायता से संपर्क करें।',
  'Too many OTP requests. Please try again after some time.': 'बहुत अधिक OTP अनुरोध। कृपया कुछ समय बाद प्रयास करें।',
  'Could not send OTP right now. Please try again.': 'अभी OTP नहीं भेजा जा सका। कृपया फिर से प्रयास करें।',
  'Please enter the OTP.': 'कृपया OTP दर्ज करें।',
  'OTP not found. Please request a new OTP.': 'OTP नहीं मिला। कृपया नया OTP मँगाएँ।',
  'OTP has expired. Please request a new OTP.': 'OTP की समय सीमा समाप्त हो गई। कृपया नया OTP मँगाएँ।',
  'Too many wrong attempts. Please request a new OTP.': 'बहुत अधिक गलत प्रयास। कृपया नया OTP मँगाएँ।',
  'Incorrect OTP. Please try again.': 'गलत OTP। कृपया फिर से प्रयास करें।',
  'OTP already used. Please request a new OTP.': 'OTP पहले ही उपयोग हो चुका है। कृपया नया OTP मँगाएँ।',
  'Something went wrong, please try again!': 'कुछ गलत हो गया, कृपया फिर से प्रयास करें!',
  'Account created successfully.': 'खाता सफलतापूर्वक बन गया।',
  'Login successful.': 'लॉगिन सफल रहा।',
  'Session expired. Please login again.': 'सत्र समाप्त हो गया। कृपया फिर से लॉगिन करें।',
  'Profile updated successfully.': 'प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई।',
  'Profile photo updated.': 'प्रोफ़ाइल फोटो अपडेट हो गई।',
  'Please choose a photo.': 'कृपया एक फोटो चुनें।',
  'Please upload a valid image.': 'कृपया सही फोटो अपलोड करें।',
  'Only JPG, JPEG, GIF or PNG photos are allowed.': 'केवल JPG, JPEG, GIF या PNG फोटो की अनुमति है।',
  'The filetype you are attempting to upload is not allowed.': 'केवल JPG, JPEG, GIF या PNG फोटो की अनुमति है।',
  'The file you are attempting to upload is larger than the permitted size.': 'फोटो का साइज़ बहुत बड़ा है (अधिकतम 5 MB)।',
  'Please enter your full name.': 'कृपया अपना पूरा नाम दर्ज करें।',
  'Please enter a valid email address.': 'कृपया सही ईमेल पता दर्ज करें।',
  'Please select a valid country.': 'कृपया सही देश चुनें।',
  'Please select a valid state for the selected country.': 'कृपया चुने गए देश का सही राज्य चुनें।',
  'Please enter a valid 6-digit PIN code.': 'कृपया 6 अंकों का सही पिन कोड दर्ज करें।',
  'Please enter a valid zip code.': 'कृपया सही ज़िप कोड दर्ज करें।',
  'Logged out successfully.': 'सफलतापूर्वक लॉगआउट हो गया।',
  'Please enter your email / mobile and password.': 'कृपया अपना ईमेल / मोबाइल और पासवर्ड दर्ज करें।',
  'Your Login ID and/or password is incorrect.': 'आपकी लॉगिन आईडी और/या पासवर्ड गलत है।',
  'Method not allowed.': 'यह अनुरोध मान्य नहीं है।',
  'Please select a dealer.': 'कृपया डीलर चुनें।',
  'Please enter a code prefix of 1 to 8 letters or numbers.': 'कृपया 1 से 8 अक्षर या अंकों का कोड प्रीफ़िक्स दर्ज करें।',
  'Please enter the number of coupons.': 'कृपया कूपन की संख्या दर्ज करें।',
  'Invalid coupon type.': 'कूपन का प्रकार सही नहीं है।',
  '1 coupon generated.': '1 कूपन बनाया गया।',
  'Coupon table is missing. Please run sql/gp_coupon.sql.': 'कूपन टेबल मौजूद नहीं है। कृपया sql/gp_coupon.sql चलाएँ।',
  'Scan table is missing. Please run sql/gp_coupon.sql and sql/gp_scan.sql.':
    'स्कैन टेबल मौजूद नहीं है। कृपया sql/gp_coupon.sql और sql/gp_scan.sql चलाएँ।',
  'Only carpenters and architects can scan coupons.': 'केवल कारपेंटर और आर्किटेक्ट ही कूपन स्कैन कर सकते हैं।',
  'Invalid QR code. Please scan a Garvit Parivar coupon.': 'गलत QR कोड। कृपया गर्वित परिवार का कूपन स्कैन करें।',
  'This coupon does not exist.': 'यह कूपन मौजूद नहीं है।',
  'This coupon is not active.': 'यह कूपन सक्रिय नहीं है।',
  'You have already scanned this coupon.': 'आप यह कूपन पहले ही स्कैन कर चुके हैं।',
  'This coupon has already been used.': 'यह कूपन पहले ही उपयोग हो चुका है।',
  'Coupon scanned successfully.': 'कूपन सफलतापूर्वक स्कैन हो गया।',
  'Wallet table is missing. Please run sql/gp_scan.sql and sql/gp_redeem_request.sql.':
    'वॉलेट टेबल मौजूद नहीं है। कृपया sql/gp_scan.sql और sql/gp_redeem_request.sql चलाएँ।',
  'Wallet is available only for carpenters and architects.': 'वॉलेट केवल कारपेंटर और आर्किटेक्ट के लिए उपलब्ध है।',
  'You already have a pending redeem request. Please wait for it to be processed.':
    'आपका एक रिडीम अनुरोध पहले से लंबित है। कृपया उसके पूरा होने तक प्रतीक्षा करें।',
  'You have no wallet balance to redeem.': 'रिडीम के लिए आपके वॉलेट में बैलेंस नहीं है।',
  'This section is only for dealers.': 'यह भाग केवल डीलर के लिए है।',
  'Invalid action.': 'अमान्य कार्य।',
  'Please enter the reason for rejection.': 'कृपया अस्वीकार करने का कारण दर्ज करें।',
  'Redeem request not found.': 'रिडीम अनुरोध नहीं मिला।',
  'This request has already been processed.': 'इस अनुरोध पर पहले ही कार्रवाई हो चुकी है।',
  'Redeem request approved.': 'रिडीम अनुरोध स्वीकार किया गया।',
  "Redeem request rejected. The amount is back in the user's wallet.":
    'रिडीम अनुरोध अस्वीकार किया गया। राशि उपयोगकर्ता के वॉलेट में वापस जुड़ गई।',
  'Please enter a valid amount to redeem.':'कृपया रिडीम के लिए सही राशि दर्ज करें।',
  'Please enter a valid UPI ID (e.g. name@bank).': 'कृपया सही UPI ID दर्ज करें (जैसे name@bank)।',
  'Amount cannot be more than your wallet balance.': 'राशि आपके वॉलेट बैलेंस से अधिक नहीं हो सकती।',
  'Wallet table needs an update. Please run the upi_id ALTER in sql/gp_redeem_request.sql.':
    'वॉलेट टेबल अपडेट करनी है। कृपया sql/gp_redeem_request.sql में upi_id वाला ALTER चलाएँ।',
  'Redeem request sent. The amount will be transferred after admin approval.':
    'रिडीम अनुरोध भेज दिया गया। एडमिन की स्वीकृति के बाद राशि भेज दी जाएगी।',
}

const SERVER_HI_PATTERNS = [
  [
    /^Too many failed attempts\. Please try again after (\d+) minutes\.$/,
    m => `बहुत अधिक असफल प्रयास। कृपया ${m[1]} मिनट बाद प्रयास करें।`,
  ],
  [
    /^Please wait (\d+) seconds before requesting a new OTP\.$/,
    m => `नया OTP मँगाने से पहले कृपया ${m[1]} सेकंड प्रतीक्षा करें।`,
  ],
  [
    /^OTP sent to your mobile\. Default OTP for now is (\w+)\.$/,
    m => `आपके मोबाइल पर OTP भेजा गया। अभी के लिए OTP ${m[1]} है।`,
  ],
  [/^OTP sent to your mobile (\+91 [0-9X]+)\.$/, m => `आपके मोबाइल ${m[1]} पर OTP भेजा गया।`],
  [/^(\d+) coupons generated\.$/, m => `${m[1]} कूपन बनाए गए।`],
  [/^Please enter the amount for (\w+)\.$/, m => `कृपया ${m[1]} के लिए राशि दर्ज करें।`],
  [
    /^Please enter a valid number of coupons for (\w+)\.$/,
    m => `कृपया ${m[1]} के लिए कूपन की सही संख्या दर्ज करें।`,
  ],
  [/^You can generate up to (\d+) coupons at a time\.$/, m => `एक बार में अधिकतम ${m[1]} कूपन बना सकते हैं।`],
  [
    /^This mobile number is already registered as (\w+)\. Please login as \w+\.$/,
    m => {
      const t = Object.values(USER_TYPE_TEXT).find(x => x.en === m[1])
      const hi = t ? t.hi : m[1]
      return `यह मोबाइल नंबर पहले से ${hi} के रूप में पंजीकृत है। कृपया ${hi} लॉगिन का उपयोग करें।`
    },
  ],
]

const HAS_DEVANAGARI = /[ऀ-ॿ]/

/** Adds the Hindi line above a known English server message. Unknown ones are left as-is. */
export const withHindi = message => {
  if (!message || HAS_DEVANAGARI.test(message)) return message
  const text = String(message).trim()
  if (SERVER_HI[text]) return biMsg(SERVER_HI[text], text)
  for (const [re, toHi] of SERVER_HI_PATTERNS) {
    const m = text.match(re)
    if (m) return biMsg(toHi(m), text)
  }
  return text
}
