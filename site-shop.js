/* Elken site-wide shopping layer — inline shopping on the cloned site.
   Self-locates its own <script src> to compute the clone root, so it works
   at any page depth. Does not modify the original theme scripts. */
(function () {
  'use strict';

  // ---- resolve clone root from this script's own src ----
  var ROOT = '';
  var me = document.querySelector('script[data-site-shop]');
  if (me && me.src) {
    var u = new URL(me.src, location.href);
    ROOT = u.pathname.replace(/site-shop\.js.*$/, '');
  }
  if (!ROOT) ROOT = '/';
  function asset(rel) { return ROOT + rel; }
  var market=window.ElkenMarket||{sg:false,name:'Malaysia',currency:'MYR',href:function(url){return url;}},sg=market.sg,cartKey=sg?'ek_site_cart:SG':'ek_site_cart';
  function goTo(url){location.assign(market.href(url));}function replacePage(url){location.replace(market.href(url));}

  // ---- styles (inject once) ----
  if (!document.querySelector('link[data-site-shop-css]')) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = asset('site-shop.css?v=invite-banner-1');
    link.setAttribute('data-site-shop-css', '');
    document.head.appendChild(link);
  }

  // ---- product data loaded via SHOP_DATA ----
  // A SKU is orderable only when both shopper tiers have a published price.
  var rawProducts = window.SHOP_DATA && window.SHOP_DATA.products;
  function publishedPrice(n) { return Number.isFinite(n) && n > 0; }
  var PRODUCTS = (Array.isArray(rawProducts) ? rawProducts : []).filter(function(p){return p && publishedPrice(p.retail) && publishedPrice(p.dealer);});
  var storeItems=new Map(PRODUCTS.map(function(p){return [p.id,p];}));
  ((window.SHOP_DATA && window.SHOP_DATA.options)||[]).forEach(function(o){
    var parent=storeItems.get(o.parent);if(!parent||!publishedPrice(o.retail)||!publishedPrice(o.dealer))return;
    storeItems.set(o.id,Object.assign({},parent,o,{name:parent.name+' · '+o.name,optionLabel:o.name,pv:0}));
  });
  var orderableIds = new Set(storeItems.keys());
  // Snapshot fixtures from the supplied UAT mobile screen. Retail prices and financing terms were not supplied.
  var memberSamples=[
    {id:'DEMO-UAT-DX-BRA',name:'ELYSYLE DX VERVE BRA',dealer:3467,pv:253,image:'wp-content/uploads/2026/10/elken-dx-verve-brassiere.webp'},
    {id:'DEMO-UAT-CONTOUR-PANTS',name:'ELYSYLE CONTOURING PANTS',dealer:863,pv:64,image:'wp-content/uploads/2026/10/elken-siltera-range-contouring-pants-1.webp'}
  ].map(function(x){return Object.assign({category:'ELYSYLE',retail:null,memberOnly:true,uatEppBadge:true},x);});
  if(sg)memberSamples=[];
  memberSamples.forEach(function(p){storeItems.set(p.id,p);});
  function visibleProducts(){return memberShopEligible(S.member)?memberSamples.concat(PRODUCTS):PRODUCTS;}
  function sampleCartKey(m){return 'ek_member_sample_cart:'+(sg?'SG:':'')+m.id;}
  function readStoreCart(member){
    if(arguments.length===0)member=load('ek_site_member',null);
    var stored=load(cartKey,[]);if(!Array.isArray(stored))stored=[];
    function qtyOK(row){return row && Number.isSafeInteger(row.qty) && row.qty>0;}
    var valid=stored.filter(function(row){return qtyOK(row) && orderableIds.has(row.id);});
    if(Array.isArray(rawProducts) && valid.length!==stored.length)save(cartKey,valid);
    var extra=memberShopEligible(member)?load(sampleCartKey(member),[]):[];
    return valid.concat(Array.isArray(extra)?extra.filter(function(row){return qtyOK(row)&&memberSamples.some(function(p){return p.id===row.id;});}):[]);
  }
  function persistStoreCart(){
    save(cartKey,S.cart.filter(function(row){return orderableIds.has(row.id);}));
    if(memberShopEligible(S.member))save(sampleCartKey(S.member),S.cart.filter(function(row){return memberSamples.some(function(p){return p.id===row.id;});}));
  }

  var STOCKISTS = [
    { id: 'STK-KL01', name: 'KL Sentral Stockist (WM)', region: 'WM', addr: 'Level 2, Nu Sentral Mall, 50470 Kuala Lumpur', hours: 'Mon–Sat 10:00 AM – 7:00 PM' },
    { id: 'STK-PG01', name: 'Penang Bayan Baru Stockist (WM)', region: 'WM', addr: 'No. 18, Jalan Tengah, 11950 Bayan Lepas, Pulau Pinang', hours: 'Mon–Sat 10:00 AM – 7:00 PM' },
    { id: 'STK-JB01', name: 'Johor Bahru Mount Austin Stockist (WM)', region: 'WM', addr: 'No. 22, Jalan Austin Heights 8/2, 81100 Johor Bahru, Johor', hours: 'Mon–Sat 10:00 AM – 7:00 PM' },
    { id: 'STK-KK01', name: 'Kota Kinabalu Sabah Stockist (EM)', region: 'EM', addr: 'Lot 15, Lorong Lintas Plaza, 88300 Kota Kinabalu, Sabah', hours: 'Mon–Sat 10:00 AM – 6:00 PM' },
    { id: 'STK-KCH01', name: 'Kuching Sarawak Stockist (EM)', region: 'EM', addr: 'No. 45, Jalan Song, 93350 Kuching, Sarawak', hours: 'Mon–Sat 10:00 AM – 6:00 PM' }
  ];

  var MY_STATES = [
    { name: 'W.P. Kuala Lumpur', region: 'WM' },
    { name: 'Selangor', region: 'WM' },
    { name: 'Pulau Pinang', region: 'WM' },
    { name: 'Johor', region: 'WM' },
    { name: 'Perak', region: 'WM' },
    { name: 'Negeri Sembilan', region: 'WM' },
    { name: 'Melaka', region: 'WM' },
    { name: 'Pahang', region: 'WM' },
    { name: 'Kedah', region: 'WM' },
    { name: 'Kelantan', region: 'WM' },
    { name: 'Terengganu', region: 'WM' },
    { name: 'Perlis', region: 'WM' },
    { name: 'W.P. Putrajaya', region: 'WM' },
    { name: 'Sabah', region: 'EM' },
    { name: 'Sarawak', region: 'EM' },
    { name: 'W.P. Labuan', region: 'EM' }
  ];

  // Offline sponsor-directory fixture — all IDs, service streets and pin coordinates are synthetic.
  // Each city has its own example service address; no data leaves the browser.
  var DEMO_SPONSORS = [
    {id:'SP-MY-101', street:'1 Jalan Demo Sentral', postcode:'50470', city:'Kuala Lumpur', state:'W.P. Kuala Lumpur', pin:[3.131,101.687]},
    {id:'SP-MY-102', street:'10 Jalan Demo Utara', postcode:'47600', city:'Subang Jaya', state:'Selangor', pin:[3.055,101.590]},
    {id:'SP-MY-103', street:'20 Jalan Demo Selatan', postcode:'47600', city:'Subang Jaya', state:'Selangor', pin:[3.032,101.594]},
    {id:'SP-MY-104', street:'4 Jalan Demo Bayan', postcode:'11950', city:'Bayan Lepas', state:'Pulau Pinang', pin:[5.322,100.284]},
    {id:'SP-MY-105', street:'5 Jalan Demo Austin', postcode:'81100', city:'Johor Bahru', state:'Johor', pin:[1.548,103.781]},
    {id:'SP-MY-106', street:'6 Jalan Demo Kinabalu', postcode:'88300', city:'Kota Kinabalu', state:'Sabah', pin:[5.954,116.094]},
    {id:'SP-MY-107', street:'7 Jalan Demo Kuching', postcode:'93350', city:'Kuching', state:'Sarawak', pin:[1.510,110.364]}
  ];
  // Sample customer locations deliberately differ from sponsor locations. Only an explicitly
  // mapped address produces a pin: never pass off a city/postcode centre as a house location.
  var DEMO_CUSTOMER_PINS = [
    ['8 Jalan Demo Sentral','50470','Kuala Lumpur','W.P. Kuala Lumpur',[3.134,101.690]],
    ['8 Jalan Demo Utara','47600','Subang Jaya','Selangor',[3.052,101.591]],
    ['8 Jalan Demo Selatan','47600','Subang Jaya','Selangor',[3.034,101.593]],
    ['8 Jalan Demo Bayan','11950','Bayan Lepas','Pulau Pinang',[5.325,100.282]],
    ['8 Jalan Demo Austin','81100','Johor Bahru','Johor',[1.550,103.780]],
    ['8 Jalan Demo Kinabalu','88300','Kota Kinabalu','Sabah',[5.955,116.096]],
    ['8 Jalan Demo Kuching','93350','Kuching','Sarawak',[1.513,110.365]]
  ];
  function demoAddrKey(s) { return String(s || '').toLowerCase().replace(/\bno\.?\s*(?=\d)/g,'').replace(/\bjln\b/g,'jalan').replace(/[^a-z0-9]+/g,' ').trim(); }
  function pinDistance(a,b) {
    var rad=Math.PI/180, dy=Math.sin((b[0]-a[0])*rad/2), dx=Math.sin((b[1]-a[1])*rad/2);
    return dy*dy + Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*dx*dx; // monotonically increasing with great-circle distance
  }
  function nearestDemoSponsor(point) {
    if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||Math.abs(point[0])>90||Math.abs(point[1])>180)return null;
    var nearest=null,best=Infinity;
    DEMO_SPONSORS.forEach(function(s){var d=pinDistance(point,s.pin);if(d<best||(d===best&&nearest&&s.id<nearest.id)){nearest=s;best=d;}});
    return nearest?nearest.id:null;
  }
  // Retry only unresolved *own-address* assignments. Never remap a bound account or use delivery/pickup addresses here.
  function resolvePendingCustomer(a,profile,list){
    if(!a||a.memberType!=='consumer'||a.sponsorSource!=='unmatched'||(a.sponsor&&a.sponsor!=='ELK-POOL-MY')||a.pendingSponsorRef||a.pendingReferral||String(profile.country||'').toUpperCase()!=='MALAYSIA')return;
    var result=newCustomerSponsor(Object.assign({},profile,{referral:'',useOwnAddress:true}),list);
    if(result.source==='nearest-demo'){a.sponsor=result.id;a.sponsorSource=result.source;}
  }
  function newCustomerSponsor(r, accounts) {
    var ref=r.referral;
    if(ref) {
      var verified=DEMO_SPONSORS.some(function(s){return s.id===ref;}) || accounts.some(function(a){return String(a.memberId||'').toUpperCase()===ref;});
      return verified ? {id:ref,source:'referral'} : {id:'ELK-POOL-MY',source:'referral-review',pendingRef:ref};
    }
    if(r.useOwnAddress) {
      var match=DEMO_CUSTOMER_PINS.find(function(v){return v[1]===r.postcode && demoAddrKey(v[2])===demoAddrKey(r.city) && demoAddrKey(v[3])===demoAddrKey(r.state) && demoAddrKey(v[0])===demoAddrKey(r.addrLine1);});
      if(match) {
        var nearest=nearestDemoSponsor(match[4]);
        if(nearest)return {id:nearest,source:'nearest-demo'};
      }
    }
    return {id:'ELK-POOL-MY',source:'unmatched'};
  }

  // ---- i18n (EN / BM / CN) ----
  var I18N = {
    en: {
      joinSignIn: 'Join / Sign in',
      cart: 'Cart',
      yourCart: 'Your cart',
      cartEmpty: 'Your cart is empty.',
      cartEmptySub: 'Browse products and add your favourites.',
      subtotal: 'Subtotal',
      bvEarned: 'BV earned',
      delivery: 'Delivery',
      freeUnlocked: 'Free shipping unlocked (≥ RM 190)',
      addMoreFree: 'Add {gap} for free home delivery (or free Stockist Pick-up)',
      proceedCo: 'Proceed to checkout',
      guestCo: 'Buy without signing in',
      cartRetail: 'Retail price', cartMember: 'Member price',
      guestFootHint: 'Sign in for member pricing, or continue at retail prices.',
      guestChoiceHint: 'Shop without signing in. After your first successful checkout, a Customer account is created from your order details.',
      addedToCart: 'Added to cart',
      priceOnReq: 'Price on request — please contact customer support',
      priceOnReqShort: 'Price on request',
      shopAll: 'Shop all products',
      shopSub: 'Unified Member / Dealer prices · BV shown per item',
      searchPh: 'Search products...',
      allCats: 'All',
      noProd: 'No products found.',
      noProdSub: 'Try another search or category.',
      signInTitle: 'Member sign in',
      signInLead: 'Sign in with your Member ID, Customer ID, phone, or email.',
      idEmailPhone: 'Member ID / Email / Phone',
      idPh: 'e.g. ELK12345, {demoCustomer}, or +60123456789',
      password: 'Password',
      pwPh: 'Your password',
      signInBtn: 'Sign in',
      newVisitor: 'New visitor?',
      regAccount: 'Register as a Member',
      demoHint: 'Demo Distributor: ELK12345 / demo123 · Demo Customer: {demoCustomer} / demo123',
      errEnterId: 'Enter your member ID, email, or phone',
      errEnterPw: 'Enter your password',
      errNotFound: 'Account not found. You can register at checkout.',
      errWrongPw: 'Incorrect password',
      welcomeBack: 'Welcome back, {name}',
      regTitle: 'Create Account — Choose Path',
      regLead: 'Select your registration path: new streamlined <b>Customer</b> or legacy <b>Member / Distributor</b>.',
      pathConsumer: 'Customer (New Path)',
      pathConsumerSub: 'No Sponsor or ID card required · Instant shopping & BV',
      pathDist: 'Member / Distributor (Legacy)',
      pathDistSub: 'Requires Sponsor ID & ELKEN ID / Verification · Full bonus plan',
      legacyNotice: '<b>Legacy Member Registration:</b> Follows the original distributor onboarding rules — Sponsor ID and ELKEN ID / Verification are mandatory.',
      fullName: 'Full name *',
      mobilePhone: 'Mobile phone *',
      emailAddr: 'Email address *',
      countryReg: 'Country / region',
      elkenVerif: 'ELKEN ID / Verification No. *',
      sponsorMand: 'Sponsor ID (Mandatory) *',
      sponsorOpt: 'Sponsor ID',
      sponsorOptHint: '(optional — blank mounts to Company Pool)',
      pwMin: 'At least 6 characters',
      regBtnDist: 'Register Legacy Member',
      regBtnCon: 'Create Customer Account',
      alreadyAcc: 'Already have an account?',
      pdpaAgree: 'I have read and agree to the <a href="#" data-pdpa-open>PDPA Privacy Notice / Notis Privasi (EN &amp; BM)</a> and consent to the processing of my personal data.',
      coolingAgree: '<b>Direct Sales Act 1993 Notice:</b> I agree to the Member Agreement &amp; Code of Ethics, and acknowledge the statutory <b>10-working-day Cooling-off Period</b>.',
      errPdpa: 'Please agree to the PDPA Privacy Notice (EN & BM) to continue.',
      errCooling: 'Please acknowledge the Direct Sales Member Agreement & 10-working-day Cooling-off Period.',
      errName: 'Enter your full name',
      errPhone: 'Enter a valid Malaysian mobile number (e.g. +60123456789 or 011-12345678)',
      errEmail: 'Enter a valid email address',
      errElkenId: 'Legacy Member registration requires ELKEN ID / Verification No.',
      errSponsor: 'Legacy Member registration requires a Sponsor ID',
      errPwLen: 'Password must be at least 6 characters',
      errSponsorMissing: 'Sponsor ID not found (demo: ELK12345)',
      coTitleGuest: 'Checkout & Register Customer',
      coTitleMember: 'Checkout',
      coBannerGuest: '<b>No Member ID?</b> Fill in your details below to auto-register as a <b>Customer</b> &amp; checkout in one step.',
      haveIdSignIn: 'Have an ID? Sign in',
      orderingAs: 'Ordering as',
      secOwner: '1. Account Owner (Auto-Register Customer)',
      secDistOpts: 'Distributor Options',
      beneficiaryId: 'Beneficiary Member ID',
      bvSalesDate: 'BV Sales Date',
      dupHintText: 'Duplicate check demo: enter an existing phone/email (e.g. <b>+60198765432</b> / <b>consumer@elken.com</b>) to trigger inline Email OTP claim.',
      testOtpBtn: 'Test Duplicate OTP',
      otpTriggered: 'Matched an existing account. Click Send Email OTP below and enter 123456.',
      otpExistsTitle: 'Account Already Exists ({id} · {role})',
      otpExistsBody: 'Account ({contact}) is already registered. Verify Email OTP right here to claim your account (cart &amp; original sponsor preserved).',
      sendOtpBtn: 'Send Email OTP',
      verifyClaimBtn: 'Verify &amp; Claim',
      orPwSignIn: 'Or sign in with password instead',
      otpSentToast: 'Demo OTP emailed to {contact}: 123456',
      otpInvalid: 'Invalid OTP (use demo code: 123456)',
      otpClaimed: 'Account {id} claimed! Continuing checkout...',
      secDeliveryGuest: '2. Delivery & Recipient',
      secDeliveryMember: 'Delivery & Shipping',
      sameAsOwner: 'Recipient is same as Account Owner (uncheck if buying for someone else)',
      recipName: 'Recipient Name',
      recipPhone: 'Recipient Phone', errRecipPhone: 'Check the recipient number and its selected country code.', dialCode: 'Country calling code',
      deliveryMethod: 'Delivery Method',
      homeDelivery: 'Home Delivery (Free ≥ RM 190)',
      stockistPickup: 'Stockist Pick-up (Always Free)',
      selectStockist: 'Select Stockist',
      addrLine1: 'Address Line 1 *',
      addrLine2: 'Address Line 2 (Optional)',
      postcode: 'Postcode (5 digits) *',
      city: 'City *',
      stateLabel: 'State / Territory *',
      zoneDetected: 'Auto-detected Zone: {zone} · Shipping {fee}',
      zoneWm: 'West Malaysia (WM)',
      zoneEm: 'East Malaysia (EM)',
      errAddrLine1: 'Enter Address Line 1',
      errPostcode: 'Enter a valid 5-digit Malaysian postcode (e.g. 47600)',
      errCity: 'Enter your city',
      errPoBox: 'P.O. Box addresses are not supported',
      secSummary: 'Order Summary',
      itemsBv: 'Items ({n}) · BV',
      shipFee: 'Shipping Fee',
      totalPayable: 'Total Payable',
      sstNote: 'Prices are inclusive of SST (where applicable).',
      btnPayGuest: 'Continue to Payment & Activate Customer',
      btnPayMember: 'Continue to Payment',
      payTitle: 'Payment Gateway (Malaysia)',
      orderNoUnpaid: 'Order No (Unpaid)',
      accStatus: 'Account Status',
      pendingConsumer: 'Pending Customer (No ID issued yet)',
      selectPayMethod: 'Select Payment Method',
      payFpx: 'FPX Online Banking',
      payFpxDesc: 'Maybank2u, CIMB, Public Bank, RHB',
      payEpp: '0% EPP Instalment',
      payEppDesc: '6 / 12 Months Bank Instalment',
      payEwallet: 'E-Wallet / DuitNow',
      payEwalletDesc: 'Touch \'n Go, GrabPay, Boost, QR',
      payIpay88: 'iPay88 Gateway',
      payIpay88Desc: 'Visa / Mastercard Credit & Debit',
      fpxBank: 'Select Bank (FPX)',
      eppPlan: 'Select Instalment Tenure',
      ewalletApp: 'Select E-Wallet',
      ipayNote: 'You will be redirected to iPay88 secured 3DS card verification.',
      twoStageHint: 'Two-stage activation: abandoning payment closes the order with ZERO zombie Customer IDs created.',
      paySuccessBtn: 'Pay & Confirm Order',
      payCancelBtn: 'Abandon / Cancel Payment',
      payAbandoned: 'Payment abandoned — order closed, no Customer ID created.',
      orderConfirmed: 'Order Confirmed',
      conActivated: 'Customer Membership Activated!',
      conActivatedSub: 'Your Customer ID has been synced. Use your phone or email next time to sign in &amp; enjoy Member Prices:',
      spByLink: 'Sponsor from referral link', spByAddress: 'Nearest demo sponsor', spForReview: 'Sponsor pending review',
      orderNo: 'Order Number',
      totalPaid: 'Total Paid',
      paymentMethod: 'Payment Method',
      bvCredited: 'BV Credited',
      done: 'Done',
      acctCenter: 'Member Account Center',
      acctGateSub: 'Sign in to view your Customer / Member profile, BV balance, order history, and upgrade options.',
      demoConBtn: 'Demo Customer ({demoCustomer})',
      demoDistBtn: 'Demo Distributor (ELK12345)',
      regConLink: 'Register Customer',
      regDistLink: 'Register Legacy Member',
      shopProducts: 'Shop Products',
      signOut: 'Sign Out',
      signedOut: 'Signed out',
      personalBv: 'Personal BV',
      totalOrders: 'Total Orders',
      acctTier: 'Account Tier',
      directNetwork: 'Direct Network',
      tabOverview: 'Overview',
      tabOrders: 'My Orders ({n})',
      tabProfile: 'Profile & Address',
      tabUpgrade: 'Upgrade to Member',
      saveChanges: 'Save Changes',
      profileSaved: 'Profile saved',
      upgradeNow: 'Upgrade Now',
      submitUpgrade: 'Submit & choose registration products',
      upgradedToast: 'Upgraded to Member! Same ID {id} retained.',
      copyLink: 'Copy Referral Link',
      copiedToast: 'Referral link copied!',
      langChanged: 'Language switched to English',
      sponsorLabel: 'Sponsor',
      sponsorPh: 'Enter IBO id or Name',
      sponsorUnknown: 'I do not know my sponsor',
      sponsorCsNote: '* Customer Service shall be in touch to assign an up-line for you.',
      sponsorMatched: 'Matched Sponsor: {name} ({id})',
      sponsorNotFound: 'Sponsor not found (demo: ELK12345 / Demo Distributor)',
      upgLead: 'Submit your details, then select at least 30 BV in the registration shop. Your account ({id}) stays a Customer until the registration payment succeeds.',
      upgSecPersonal: '1. Personal & Identity Details',
      upgSalutation: 'Salutation *',
      upgGender: 'Gender *',
      upgGenderM: 'Male',
      upgGenderF: 'Female',
      upgDob: 'Date of Birth *',
      upgNationality: 'Nationality *',
      upgIdType: 'ID Type *',
      upgIdOptId: 'ID',
      upgIdOptPassport: 'Passport',
      upgIdNo: 'ID / Passport No. *',
      upgSecContact: '2. Contact & Correspondence Address',
      upgSecBank: '3. Bank Account Details (Optional — for future bonus)',
      upgBankName: 'Bank Name',
      upgBankAcct: 'Bank Account No.',
      upgBankHint: 'Commission payouts and CP58 tax reporting are handled in a separate system; you may also update this later.',
      viewDetail: 'Details',
      orderDetailTitle: 'Order Details',
      orderDate: 'Order Date',
      orderStatus: 'Status',
      statusPaid: 'Paid',
      recipient: 'Recipient',
      deliveryAddr: 'Delivery Address',
      orderItems: 'Order Items',
      noItemsSnap: 'Itemized product details are unavailable for this legacy demo order.',
      errDob: 'Enter your date of birth',
      errAge18: 'Applicant must be at least 18 years old',
      errIdNo: 'Enter your ID / Passport number',
      tabAddresses: 'Addresses',
      tabSecurity: 'Change Password',
      addAddrBtn: '+ Add New Address',
      editAddrBtn: 'Edit',
      delAddrBtn: 'Delete',
      setDefaultBtn: 'Set as Default',
      defaultBadge: 'Default',
      addrLabel: 'Address Label (Optional)',
      addrLabelPh: 'e.g. Home, Office',
      setAsDefault: 'Set as default shipping address',
      addrSaved: 'Shipping address saved',
      addrDeleted: 'Shipping address deleted',
      addrDefaultSet: 'Default shipping address updated',
      addrEmpty: 'No saved shipping addresses yet. Add one for faster checkout.',
      savedAddrSelect: 'Saved Shipping Address',
      newAddrOpt: 'Enter a different address',
      changePwTitle: 'Change Password',
      changePwLead: 'Update your account password. Use at least 6 characters and keep it private.',
      curPw: 'Current Password *',
      newPw: 'New Password *',
      confirmPw: 'Confirm New Password *',
      changePwBtn: 'Update Password',
      pwChanged: 'Password updated successfully',
      errCurPwWrong: 'Current password is incorrect',
      errPwMismatch: 'New password and confirmation do not match',
      errPwSame: 'New password must be different from current password',
      downloadInvoice: 'Invoice',
      invoiceDownloaded: 'Invoice {no} downloaded',
      rw_regular: "Standard coupons",
      rw_prp: "PRP coupons",
      rw_balance: "PRP balance",
      rw_redeem: "Redeem",
      rw_choice: "Choose a PRP coupon",
      rw_confirm: "Confirm redemption",
      rw_after: "Balance after redemption",
      rw_short: "Need {n} more PRP",
      rw_choose: "Select an available coupon to continue.",
      rw_none: "Not enough PRP for any coupon yet.",
      rw_done: "Coupon added to your PRP wallet.",
      rw_failed: "Could not save the redemption. Please try again.",
      rw_rules: "Demo rewards · Valid for 30 days from redemption.",
      rw_wallet: "Coupon wallet",
      rw_walletHint: "Find your vouchers, check their terms and use them at checkout.",
      rw_claimTitle: "Have a promo code?",
      rw_prpEmpty: "No PRP coupons here yet. Redeem points to add a voucher.",
      rw_cancel: "Cancel",
      rw_voucher: "RM {n} PRP voucher",
      rw_ready: "Available to redeem",
      tabCoupons: 'My Coupons ({n})',
      couponClaimPh: 'Enter promo code (e.g. ELK50VIP, ELKEN2026)',
      couponClaimBtn: 'Claim',
      couponClaimHint: 'Demo promo codes: ELK50VIP (RM 50 off, min RM 400) · ELKEN2026 (RM 20 off, min RM 180)',
      couponFilterAll: 'All',
      couponFilterAvail: 'Available',
      couponFilterUsed: 'Used',
      couponFilterExp: 'Expired',
      couponStatusAvail: 'Available',
      couponStatusUsed: 'Used',
      couponStatusExp: 'Expired',
      couponMinSpend: 'Min spend {min}',
      couponNoMin: 'No minimum spend',
      couponMaxCap: 'Max {max}',
      couponExpiry: 'Valid until {date}',
      couponCopyCode: 'Copy Code',
      couponCodeCopied: 'Coupon code {code} copied!',
      couponUseNow: 'Use Now',
      couponEmpty: 'No coupons in this category.',
      couponClaimed: 'Coupon {code} claimed!',
      couponErrEmpty: 'Enter a promo code',
      couponErrInvalid: 'Invalid promo code (try ELK50VIP or ELKEN2026)',
      couponErrDup: 'You have already claimed this coupon',
      couponSelect: 'Apply Coupon',
      couponNone: 'No coupon applied',
      couponDiscount: 'Coupon Discount'
    },
    bm: {
      joinSignIn: 'Daftar / Log Masuk',
      cart: 'Troli',
      yourCart: 'Troli Anda',
      cartEmpty: 'Troli anda kosong.',
      cartEmptySub: 'Layari produk dan tambah pilihan kegemaran anda.',
      subtotal: 'Jumlah Kecil',
      bvEarned: 'BV Diperolehi',
      delivery: 'Penghantaran',
      freeUnlocked: 'Penghantaran percuma dibuka (≥ RM 190)',
      addMoreFree: 'Tambah {gap} untuk penghantaran percuma (atau Ambil di Stockist percuma)',
      proceedCo: 'Terus ke Pembayaran',
      guestCo: 'Beli tanpa log masuk',
      cartRetail: 'Harga runcit', cartMember: 'Harga ahli',
      guestFootHint: 'Log masuk untuk harga ahli atau teruskan dengan harga runcit.',
      guestChoiceHint: 'Beli tanpa log masuk. Akaun Customer diwujudkan secara automatik selepas pembayaran pertama berjaya.',
      addedToCart: 'Ditambah ke troli',
      priceOnReq: 'Harga atas permintaan — sila hubungi khidmat pelanggan',
      priceOnReqShort: 'Harga atas permintaan',
      shopAll: 'Beli semua produk',
      shopSub: 'Harga Ahli / Pengedar Seragam · BV dipaparkan setiap item',
      searchPh: 'Cari produk...',
      allCats: 'Semua',
      noProd: 'Tiada produk ditemui.',
      noProdSub: 'Cuba carian atau kategori lain.',
      signInTitle: 'Log Masuk Ahli',
      signInLead: 'Log masuk menggunakan ID Ahli, ID Customer, telefon, atau e-mel anda.',
      idEmailPhone: 'ID Ahli / E-mel / Telefon',
      idPh: 'cth. ELK12345, {demoCustomer}, atau +60123456789',
      password: 'Kata Laluan',
      pwPh: 'Kata laluan anda',
      signInBtn: 'Log Masuk',
      newVisitor: 'Pengunjung baharu?',
      regAccount: 'Daftar sebagai Member',
      demoHint: 'Demo Pengedar: ELK12345 / demo123 · Demo Customer: {demoCustomer} / demo123',
      errEnterId: 'Masukkan ID ahli, e-mel atau telefon anda',
      errEnterPw: 'Masukkan kata laluan anda',
      errNotFound: 'Akaun tidak ditemui. Anda boleh mendaftar semasa pembayaran.',
      errWrongPw: 'Kata laluan tidak sah',
      welcomeBack: 'Selamat kembali, {name}',
      regTitle: 'Cipta Akaun — Pilih Laluan',
      regLead: 'Pilih laluan pendaftaran anda: <b>Customer</b> baharu yang ringkas atau <b>Ahli / Pengedar (Legacy)</b>.',
      pathConsumer: 'Customer (Laluan Baharu)',
      pathConsumerSub: 'Tiada Penaja atau kad pengenalan diperlukan · Belian & BV segera',
      pathDist: 'Ahli / Pengedar (Legacy)',
      pathDistSub: 'Perlu ID Penaja & Pengesahan ELKEN · Pelan bonus penuh',
      legacyNotice: '<b>Pendaftaran Ahli Legacy:</b> Mengikut peraturan asal pengedar — ID Penaja dan No. Pengesahan ELKEN adalah wajib.',
      fullName: 'Nama penuh *',
      mobilePhone: 'No. telefon bimbit *',
      emailAddr: 'Alamat e-mel *',
      countryReg: 'Negara / wilayah',
      elkenVerif: 'No. ID / Pengesahan ELKEN *',
      sponsorMand: 'ID Penaja (Wajib) *',
      sponsorOpt: 'ID Penaja',
      sponsorOptHint: '(pilihan — kosong akan dipautkan ke Kolam Syarikat)',
      pwMin: 'Sekurang-kurangnya 6 aksara',
      regBtnDist: 'Daftar Ahli Legacy',
      regBtnCon: 'Cipta Akaun Customer',
      alreadyAcc: 'Sudah mempunyai akaun?',
      pdpaAgree: 'Saya telah membaca dan bersetuju dengan <a href="#" data-pdpa-open>Notis Privasi PDPA / Privacy Notice (BM &amp; EN)</a> dan memberi kebenaran pemprosesan data peribadi saya.',
      coolingAgree: '<b>Notis Akta Jualan Langsung 1993:</b> Saya bersetuju dengan Perjanjian Ahli &amp; Kod Etika, serta maklum akan <b>Tempoh Bertenang 10 hari bekerja (Cooling-off Period)</b>.',
      errPdpa: 'Sila bersetuju dengan Notis Privasi PDPA (BM & EN) untuk meneruskan.',
      errCooling: 'Sila sahkan Perjanjian Ahli Jualan Langsung & Tempoh Bertenang 10 hari bekerja.',
      errName: 'Masukkan nama penuh anda',
      errPhone: 'Masukkan nombor telefon Malaysia yang sah (cth. +60123456789 atau 011-12345678)',
      errEmail: 'Masukkan alamat e-mel yang sah',
      errElkenId: 'Pendaftaran Ahli Legacy memerlukan No. Pengesahan ELKEN',
      errSponsor: 'Pendaftaran Ahli Legacy memerlukan ID Penaja',
      errPwLen: 'Kata laluan mestilah sekurang-kurangnya 6 aksara',
      errSponsorMissing: 'ID Penaja tidak ditemui (demo: ELK12345)',
      coTitleGuest: 'Pembayaran & Daftar Customer',
      coTitleMember: 'Pembayaran',
      coBannerGuest: '<b>Tiada ID Ahli?</b> Isi maklumat anda di bawah untuk mendaftar sebagai <b>Customer</b> &amp; membuat pembayaran sekali gus.',
      haveIdSignIn: 'Ada ID? Log masuk',
      orderingAs: 'Pesanan sebagai',
      secOwner: '1. Pemilik Akaun (Auto-Daftar Customer)',
      secDistOpts: 'Pilihan Pengedar',
      beneficiaryId: 'ID Ahli Penerima BV',
      bvSalesDate: 'Tarikh Jualan BV',
      dupHintText: 'Demo sekatan pendua: masukkan telefon/e-mel sedia ada (cth. <b>+60198765432</b> / <b>consumer@elken.com</b>) untuk tuntutan OTP E-mel.',
      testOtpBtn: 'Uji OTP Pendua',
      otpTriggered: 'Akaun sedia ada ditemui. Klik Hantar OTP E-mel dan masukkan 123456.',
      otpExistsTitle: 'Akaun Sudah Wujud ({id} · {role})',
      otpExistsBody: 'Akaun ({contact}) sudah berdaftar. Sahkan OTP E-mel di sini untuk menuntut akaun anda (troli &amp; penaja asal dikekalkan).',
      sendOtpBtn: 'Hantar OTP E-mel',
      verifyClaimBtn: 'Sahkan &amp; Tuntut',
      orPwSignIn: 'Atau log masuk dengan kata laluan',
      otpSentToast: 'OTP Demo dihantar ke e-mel {contact}: 123456',
      otpInvalid: 'OTP tidak sah (gunakan kod demo: 123456)',
      otpClaimed: 'Akaun {id} berjaya dituntut! Meneruskan pembayaran...',
      secDeliveryGuest: '2. Penghantaran & Penerima',
      secDeliveryMember: 'Penghantaran & Alamat',
      sameAsOwner: 'Penerima sama seperti Pemilik Akaun (nyahpilih jika membeli untuk orang lain)',
      recipName: 'Nama Penerima',
      recipPhone: 'Telefon Penerima', errRecipPhone: 'Semak nombor penerima dan kod negara yang dipilih.', dialCode: 'Kod negara',
      deliveryMethod: 'Kaedah Penghantaran',
      homeDelivery: 'Penghantaran ke Rumah (Percuma ≥ RM 190)',
      stockistPickup: 'Ambil di Stockist (Sentiasa Percuma)',
      selectStockist: 'Pilih Stockist',
      addrLine1: 'Baris Alamat 1 *',
      addrLine2: 'Baris Alamat 2 (Pilihan)',
      postcode: 'Poskod (5 digit) *',
      city: 'Bandar *',
      stateLabel: 'Negeri / Wilayah *',
      zoneDetected: 'Zon Dikesan Automatik: {zone} · Caj {fee}',
      zoneWm: 'Semenanjung Malaysia (WM)',
      zoneEm: 'Sabah & Sarawak (EM)',
      errAddrLine1: 'Masukkan Baris Alamat 1',
      errPostcode: 'Masukkan poskod Malaysia 5 digit yang sah (cth. 47600)',
      errCity: 'Masukkan nama bandar',
      errPoBox: 'Alamat Peti Surat (P.O. Box) tidak disokong',
      secSummary: 'Ringkasan Pesanan',
      itemsBv: 'Item ({n}) · BV',
      shipFee: 'Caj Penghantaran',
      totalPayable: 'Jumlah Perlu Dibayar',
      sstNote: 'Harga termasuk SST (jika berkenaan).',
      btnPayGuest: 'Teruskan Pembayaran & Aktifkan Customer',
      btnPayMember: 'Teruskan ke Pembayaran',
      payTitle: 'Gerbang Pembayaran (Malaysia)',
      orderNoUnpaid: 'No. Pesanan (Belum Dibayar)',
      accStatus: 'Status Akaun',
      pendingConsumer: 'Customer Menunggu (Tiada ID dikeluarkan lagi)',
      selectPayMethod: 'Pilih Kaedah Pembayaran',
      payFpx: 'Perbankan Dalam Talian FPX',
      payFpxDesc: 'Maybank2u, CIMB, Public Bank, RHB',
      payEpp: 'Ansuran 0% EPP',
      payEppDesc: 'Ansuran Bank 6 / 12 Bulan',
      payEwallet: 'E-Dompet / DuitNow',
      payEwalletDesc: 'Touch \'n Go, GrabPay, Boost, QR',
      payIpay88: 'Gerbang iPay88',
      payIpay88Desc: 'Kad Kredit / Debit Visa & Mastercard',
      fpxBank: 'Pilih Bank (FPX)',
      eppPlan: 'Pilih Tempoh Ansuran',
      ewalletApp: 'Pilih E-Dompet',
      ipayNote: 'Anda akan dibawa ke pengesahan kad 3DS selamat iPay88.',
      twoStageHint: 'Pengaktifan dua peringkat: membatalkan bayaran akan menutup pesanan tanpa mencipta ID Customer terbiar.',
      paySuccessBtn: 'Bayar & Sahkan Pesanan',
      payCancelBtn: 'Batal / Tinggalkan Pembayaran',
      payAbandoned: 'Pembayaran dibatalkan — pesanan ditutup, tiada ID Customer dicipta.',
      orderConfirmed: 'Pesanan Disahkan',
      conActivated: 'Keahlian Customer Diaktifkan!',
      conActivatedSub: 'ID Customer anda telah disegerakkan. Gunakan telefon atau e-mel anda untuk log masuk &amp; nikmati Harga Ahli:',
      spByLink: 'Penaja melalui pautan rujukan', spByAddress: 'Penaja demo terdekat', spForReview: 'Penaja menunggu semakan',
      orderNo: 'Nombor Pesanan',
      totalPaid: 'Jumlah Dibayar',
      paymentMethod: 'Kaedah Pembayaran',
      bvCredited: 'BV Dikreditkan',
      done: 'Selesai',
      acctCenter: 'Pusat Akaun Ahli',
      acctGateSub: 'Log masuk untuk melihat profil Customer / Ahli, baki BV, sejarah pesanan, dan pilihan naik taraf.',
      demoConBtn: 'Demo Customer ({demoCustomer})',
      demoDistBtn: 'Demo Pengedar (ELK12345)',
      regConLink: 'Daftar Customer',
      regDistLink: 'Daftar Ahli Legacy',
      shopProducts: 'Beli Produk',
      signOut: 'Log Keluar',
      signedOut: 'Telah log keluar',
      personalBv: 'BV Peribadi',
      totalOrders: 'Jumlah Pesanan',
      acctTier: 'Peringkat Akaun',
      directNetwork: 'Rangkaian Terus',
      tabOverview: 'Ringkasan',
      tabOrders: 'Pesanan Saya ({n})',
      tabProfile: 'Profil & Alamat',
      tabUpgrade: 'Naik Taraf ke Ahli',
      saveChanges: 'Simpan Perubahan',
      profileSaved: 'Profil disimpan',
      upgradeNow: 'Naik Taraf Sekarang',
      submitUpgrade: 'Hantar dan pilih produk pendaftaran',
      upgradedToast: 'Berjaya dinaik taraf ke Ahli! ID sama {id} dikekalkan.',
      copyLink: 'Salin Pautan Rujukan',
      copiedToast: 'Pautan rujukan disalin!',
      langChanged: 'Bahasa ditukar ke Bahasa Malaysia',
      sponsorLabel: 'Sponsor',
      sponsorPh: 'Enter IBO id or Name',
      sponsorUnknown: 'I do not know my sponsor',
      sponsorCsNote: '* Customer Service shall be in touch to assign an up-line for you.',
      sponsorMatched: 'Penaja Dipadankan: {name} ({id})',
      sponsorNotFound: 'Penaja tidak ditemui (demo: ELK12345 / Demo Distributor)',
      upgLead: 'Hantar butiran anda, kemudian pilih produk sekurang-kurangnya 30 BV di kedai pendaftaran. Akaun ({id}) kekal Customer sehingga bayaran pendaftaran berjaya.',
      upgSecPersonal: '1. Maklumat Peribadi & Pengenalan',
      upgSalutation: 'Gelaran *',
      upgGender: 'Jantina *',
      upgGenderM: 'Lelaki',
      upgGenderF: 'Perempuan',
      upgDob: 'Tarikh Lahir *',
      upgNationality: 'Warganegara *',
      upgIdType: 'Jenis Pengenalan *',
      upgIdOptId: 'ID (Kad Pengenalan)',
      upgIdOptPassport: 'Pasport',
      upgIdNo: 'No. ID / Pasport *',
      upgSecContact: '2. Alamat Surat-Menyurat & Hubungan',
      upgSecBank: '3. Maklumat Bank (Pilihan — untuk bonus akan datang)',
      upgBankName: 'Nama Bank',
      upgBankAcct: 'No. Akaun Bank',
      upgBankHint: 'Pembayaran komisen dan cukai CP58 diuruskan dalam sistem berasingan; anda boleh kemas kini kemudian.',
      viewDetail: 'Butiran',
      orderDetailTitle: 'Butiran Pesanan',
      orderDate: 'Tarikh Pesanan',
      orderStatus: 'Status',
      statusPaid: 'Dibayar',
      recipient: 'Penerima',
      deliveryAddr: 'Alamat Penghantaran',
      orderItems: 'Item Pesanan',
      noItemsSnap: 'Butiran produk terperinci tidak tersedia untuk pesanan lama ini.',
      errDob: 'Masukkan tarikh lahir anda',
      errAge18: 'Pemohon mestilah berumur sekurang-kurangnya 18 tahun',
      errIdNo: 'Masukkan nombor ID / Pasport anda',
      tabAddresses: 'Alamat',
      tabSecurity: 'Tukar Kata Laluan',
      addAddrBtn: '+ Tambah Alamat Baharu',
      editAddrBtn: 'Sunting',
      delAddrBtn: 'Padam',
      setDefaultBtn: 'Jadikan Lalai',
      defaultBadge: 'Lalai',
      addrLabel: 'Label Alamat (Pilihan)',
      addrLabelPh: 'cth. Rumah, Pejabat',
      setAsDefault: 'Jadikan alamat penghantaran lalai',
      addrSaved: 'Alamat penghantaran disimpan',
      addrDeleted: 'Alamat penghantaran dipadam',
      addrDefaultSet: 'Alamat penghantaran lalai dikemas kini',
      addrEmpty: 'Tiada alamat tersimpan lagi. Tambah alamat untuk pembayaran lebih pantas.',
      savedAddrSelect: 'Alamat Penghantaran Tersimpan',
      newAddrOpt: 'Masukkan alamat lain',
      changePwTitle: 'Tukar Kata Laluan',
      changePwLead: 'Kemas kini kata laluan akaun anda. Gunakan sekurang-kurangnya 6 aksara.',
      curPw: 'Kata Laluan Semasa *',
      newPw: 'Kata Laluan Baharu *',
      confirmPw: 'Sahkan Kata Laluan Baharu *',
      changePwBtn: 'Kemas Kini Kata Laluan',
      pwChanged: 'Kata laluan berjaya dikemas kini',
      errCurPwWrong: 'Kata laluan semasa tidak sah',
      errPwMismatch: 'Kata laluan baharu dan pengesahan tidak sepadan',
      errPwSame: 'Kata laluan baharu mestilah berbeza daripada kata laluan semasa',
      downloadInvoice: 'Invois',
      invoiceDownloaded: 'Invois {no} dimuat turun',
      rw_regular: "Kupon biasa",
      rw_prp: "Kupon PRP",
      rw_balance: "Baki PRP",
      rw_redeem: "Tebus",
      rw_choice: "Pilih kupon PRP",
      rw_confirm: "Sahkan penebusan",
      rw_after: "Baki selepas penebusan",
      rw_short: "Perlu {n} PRP lagi",
      rw_choose: "Pilih kupon yang tersedia untuk meneruskan.",
      rw_none: "Baki PRP belum mencukupi untuk mana-mana kupon.",
      rw_done: "Kupon ditambah ke dompet PRP anda.",
      rw_failed: "Penebusan tidak dapat disimpan. Cuba lagi.",
      rw_rules: "Ganjaran demo · Sah selama 30 hari dari tarikh penebusan.",
      rw_wallet: "Dompet kupon",
      rw_walletHint: "Lihat baucar, semak syarat dan gunakan semasa pembayaran.",
      rw_claimTitle: "Ada kod promo?",
      rw_prpEmpty: "Belum ada kupon PRP. Tebus mata untuk mendapatkan baucar.",
      rw_cancel: "Batal",
      rw_voucher: "Baucar PRP RM {n}",
      rw_ready: "Boleh ditebus",
      tabCoupons: 'Kupon Saya ({n})',
      couponClaimPh: 'Masukkan kod promo (cth. ELK50VIP, ELKEN2026)',
      couponClaimBtn: 'Tuntut',
      couponClaimHint: 'Kod promo demo: ELK50VIP (Potongan RM 50, min RM 400) · ELKEN2026 (Potongan RM 20, min RM 180)',
      couponFilterAll: 'Semua',
      couponFilterAvail: 'Tersedia',
      couponFilterUsed: 'Telah Diguna',
      couponFilterExp: 'Tamat Tempoh',
      couponStatusAvail: 'Tersedia',
      couponStatusUsed: 'Telah Diguna',
      couponStatusExp: 'Tamat Tempoh',
      couponMinSpend: 'Belian min {min}',
      couponNoMin: 'Tiada belian minimum',
      couponMaxCap: 'Maks {max}',
      couponExpiry: 'Sah sehingga {date}',
      couponCopyCode: 'Salin Kod',
      couponCodeCopied: 'Kod kupon {code} disalin!',
      couponUseNow: 'Guna Sekarang',
      couponEmpty: 'Tiada kupon dalam kategori ini.',
      couponClaimed: 'Kupon {code} berjaya dituntut!',
      couponErrEmpty: 'Masukkan kod promo',
      couponErrInvalid: 'Kod promo tidak sah (cuba ELK50VIP atau ELKEN2026)',
      couponErrDup: 'Anda telah menuntut kupon ini',
      couponSelect: 'Guna Kupon',
      couponNone: 'Tiada kupon digunakan',
      couponDiscount: 'Diskaun Kupon'
    },
    cn: {
      joinSignIn: '注册 / 登录',
      cart: '购物车',
      yourCart: '我的购物车',
      cartEmpty: '购物车还是空的。',
      cartEmptySub: '浏览商品并添加您喜爱的产品。',
      subtotal: '商品小计',
      bvEarned: '获得 BV',
      delivery: '配送方式',
      freeUnlocked: '已享免运费 (满 RM 190)',
      addMoreFree: '再买 {gap} 即享宅配免运费（或选择 Stockist 自提点免运费）',
      proceedCo: '去结算',
      guestCo: '不登录购买',
      cartRetail: '零售价', cartMember: '会员价',
      guestFootHint: '登录后享会员价，也可按零售价继续购买。',
      guestChoiceHint: '无需单独注册。首次以游客身份成功结账后，系统会自动创建 Customer 账号。',
      addedToCart: '已加入购物车',
      priceOnReq: '价格需咨询 — 请联系客服支持',
      priceOnReqShort: '价格需咨询',
      shopAll: '选购全部商品',
      shopSub: '全站统一会员价 (Dealer Price) · 单品均标注 BV',
      searchPh: '搜索商品名称...',
      allCats: '全部',
      noProd: '未找到相关商品。',
      noProdSub: '请尝试更换关键词或分类。',
      signInTitle: '会员登录',
      signInLead: '支持使用会员号、Customer ID、手机号或邮箱登录。',
      idEmailPhone: '会员号 / 邮箱 / 手机号',
      idPh: '例如 ELK12345、{demoCustomer} 或 +60123456789',
      password: '密码',
      pwPh: '请输入密码',
      signInBtn: '立即登录',
      newVisitor: '还没有账号？',
      regAccount: '注册为 Member',
      demoHint: '演示经营者：ELK12345 / demo123 · 演示消费会员：{demoCustomer} / demo123',
      errEnterId: '请输入会员号、邮箱或手机号',
      errEnterPw: '请输入密码',
      errNotFound: '未找到该账号，您可以直接在结账时注册。',
      errWrongPw: '密码不正确',
      welcomeBack: '欢迎回来，{name}',
      regTitle: '创建账号 — 选择注册路径',
      regLead: '请选择注册类型：新版极简 <b>Customer（消费会员）</b> 或传统 <b>老会员 / 经营者（Legacy）</b>。',
      pathConsumer: 'Customer（新版路径）',
      pathConsumerSub: '无需推荐人与证件审核 · 即刻购物并累积 BV',
      pathDist: '老会员 / 经营者（Legacy）',
      pathDistSub: '需填写推荐人 ID 与 ELKEN 认证号 · 享完整奖金制度',
      legacyNotice: '<b>传统老会员注册：</b>沿用原经营者入网规范，推荐人 ID（Sponsor ID）与 ELKEN 认证号均为必填项。',
      fullName: '真实姓名 *',
      mobilePhone: '马来西亚手机号 *',
      emailAddr: '电子邮箱 *',
      countryReg: '国家 / 地区',
      elkenVerif: 'ELKEN 认证编号 *',
      sponsorMand: '推荐人 ID（必填）*',
      sponsorOpt: '推荐人 ID',
      sponsorOptHint: '（选填 — 留空将挂载至公司公池）',
      pwMin: '至少 6 位字符',
      regBtnDist: '提交老会员注册',
      regBtnCon: '创建 Customer 账号',
      alreadyAcc: '已有账号？',
      pdpaAgree: '我已阅读并同意 <a href="#" data-pdpa-open>PDPA 双语隐私声明（EN &amp; BM）</a>，并授权处理我的个人数据。',
      coolingAgree: '<b>1993年直销法令提示：</b>我同意遵守会员协议与道德守则，并知悉享有法定 <b>10 个工作日冷静期（Cooling-off Period）</b>。',
      errPdpa: '请先勾选同意 PDPA 双语隐私声明（EN & BM）。',
      errCooling: '请先勾选确认直销会员协议及 10 个工作日冷静期说明。',
      errName: '请输入您的姓名',
      errPhone: '请输入有效的马来西亚手机号（如 +60123456789 或 011-12345678）',
      errEmail: '请输入有效的电子邮箱地址',
      errElkenId: '老会员注册必须填写 ELKEN 认证编号',
      errSponsor: '老会员注册必须填写推荐人 ID',
      errPwLen: '密码长度至少为 6 位',
      errSponsorMissing: '未找到该推荐人 ID（演示可用：ELK12345）',
      coTitleGuest: '结账并自动注册 Customer',
      coTitleMember: '确认订单并结账',
      coBannerGuest: '<b>没有会员号？</b>填写下方资料即可在下单同时自动成为 <b>Customer</b>。',
      haveIdSignIn: '已有账号？去登录',
      orderingAs: '当前下单身份',
      secOwner: '1. 账号归属人（自动注册 Customer）',
      secDistOpts: '经营者下单选项',
      beneficiaryId: '业绩归属会员号',
      bvSalesDate: 'BV 业绩归属日期',
      dupHintText: '防重拦截演示：输入已注册手机/邮箱（如 <b>+60198765432</b> / <b>consumer@elken.com</b>）将原地弹出 Email OTP 认领。',
      testOtpBtn: '一键测试防重OTP',
      otpTriggered: '已找到现有账号，请在下方点击发送 Email OTP 并输入 123456 认领',
      otpExistsTitle: '检测到已有账号 ({id} · {role})',
      otpExistsBody: '账号（{contact}）已注册。请在此原地完成 Email OTP 验证并认领账号（保留当前购物车与原推荐关系）。',
      sendOtpBtn: '发送 Email OTP',
      verifyClaimBtn: '验证并认领账号',
      orPwSignIn: '或改用密码登录',
      otpSentToast: '演示验证码已发送至邮箱 {contact}：123456',
      otpInvalid: '验证码错误（演示验证码为：123456）',
      otpClaimed: '已成功认领账号 {id}！正在继续结账...',
      secDeliveryGuest: '2. 收货人及配送信息',
      secDeliveryMember: '收货及配送方式',
      sameAsOwner: '收货人与账号归属人一致（代买或送礼请取消勾选）',
      recipName: '收货人姓名',
      recipPhone: '收货人电话', errRecipPhone: '请检查收货人号码和所选的国家区号。', dialCode: '国家或地区区号',
      deliveryMethod: '配送方式',
      homeDelivery: '送货上门（满 RM 190 免运费）',
      stockistPickup: 'Stockist 自提点自取（全程免运费）',
      selectStockist: '选择 Stockist 自提点',
      addrLine1: '详细地址第 1 行 *',
      addrLine2: '详细地址第 2 行（选填）',
      postcode: '邮政编码（5位数字）*',
      city: '城市 *',
      stateLabel: '州属 / 联邦直辖区 *',
      zoneDetected: '系统自动识别区域：{zone} · 运费 {fee}',
      zoneWm: '西马 (West Malaysia / WM)',
      zoneEm: '东马 (East Malaysia / EM)',
      errAddrLine1: '请输入详细地址第 1 行',
      errPostcode: '请输入有效的 5 位马来西亚邮编（如 47600）',
      errCity: '请输入城市名称',
      errPoBox: '不支持邮政信箱 (P.O. Box) 地址',
      secSummary: '订单汇总',
      itemsBv: '商品 ({n} 件) · BV',
      shipFee: '运费',
      totalPayable: '应付总额',
      sstNote: '以上价格已含 SST 销售与服务税（如适用）。',
      btnPayGuest: '前往支付并激活 Customer',
      btnPayMember: '前往支付',
      payTitle: '马来西亚在线支付网关',
      orderNoUnpaid: '待支付订单号',
      accStatus: '账号状态',
      pendingConsumer: '待激活 Customer（支付成功后正式生成 ID）',
      selectPayMethod: '选择支付方式',
      payFpx: 'FPX 在线网银',
      payFpxDesc: 'Maybank2u, CIMB, Public Bank, RHB',
      payEpp: 'EPP 0% 银行分期',
      payEppDesc: '支持 6 期 / 12 期免息分期',
      payEwallet: '电子钱包 / DuitNow',
      payEwalletDesc: 'Touch \'n Go, GrabPay, Boost, QR',
      payIpay88: 'iPay88 支付网关',
      payIpay88Desc: 'Visa / Mastercard 信用卡及借记卡',
      fpxBank: '选择网银银行 (FPX)',
      eppPlan: '选择分期期数',
      ewalletApp: '选择电子钱包',
      ipayNote: '将跳转至 iPay88 安全 3DS 银行卡验证页面。',
      twoStageHint: '两阶段激活机制：若放弃支付，订单直接关闭，老系统不会产生僵尸 Customer 账号。',
      paySuccessBtn: '确认支付并完成下单',
      payCancelBtn: '放弃 / 取消支付',
      payAbandoned: '已放弃支付 — 订单关闭，未创建任何 Customer 账号。',
      orderConfirmed: '订单已确认',
      conActivated: 'Customer 会员资格已激活！',
      conActivatedSub: '您的 Customer ID 已同步生成，下次可直接使用手机号或邮箱登录：',
      spByLink: '来自推荐链接的 Sponsor', spByAddress: '就近分配的演示 Sponsor', spForReview: 'Sponsor 待核实，暂存公司公池',
      orderNo: '订单号',
      totalPaid: '实付金额',
      paymentMethod: '支付方式',
      bvCredited: '已入账 BV',
      done: '完成',
      acctCenter: '会员账户中心',
      acctGateSub: '登录后可查看 Customer / 会员资料、BV 余额、历史订单及升级会员入口。',
      demoConBtn: '演示 Customer ({demoCustomer})',
      demoDistBtn: '演示经营者 (ELK12345)',
      regConLink: '注册 Customer',
      regDistLink: '注册老会员',
      shopProducts: '去购物',
      signOut: '退出登录',
      signedOut: '已退出登录',
      personalBv: '个人累积 BV',
      totalOrders: '历史订单数',
      acctTier: '当前会员等级',
      directNetwork: '直推网络',
      tabOverview: '账户概览',
      tabOrders: '我的订单 ({n})',
      tabProfile: '个人资料与地址',
      tabUpgrade: '升级为会员',
      saveChanges: '保存修改',
      profileSaved: '个人资料已保存',
      upgradeNow: '立即升级',
      submitUpgrade: '提交并选择注册商品',
      upgradedToast: '已成功升级为会员！原会员号 {id} 保持不变。',
      copyLink: '复制推广链接',
      copiedToast: '推广链接已复制！',
      langChanged: '界面语言已切换为中文',
      sponsorLabel: 'Sponsor',
      sponsorPh: 'Enter IBO id or Name',
      sponsorUnknown: 'I do not know my sponsor',
      sponsorCsNote: '* Customer Service shall be in touch to assign an up-line for you.',
      sponsorMatched: '已匹配推荐人：{name} ({id})',
      sponsorNotFound: '未找到该推荐人（演示可用：ELK12345 / Demo Distributor）',
      upgLead: '提交资料后，请在注册商城选择合计至少 30 BV 的注册商品。注册订单支付成功后才会升级，您的账号（{id}）和历史订单保持不变。',
      upgSecPersonal: '1. 个人与证件资料',
      upgSalutation: '称谓 *',
      upgGender: '性别 *',
      upgGenderM: '男 (Male)',
      upgGenderF: '女 (Female)',
      upgDob: '出生日期 *',
      upgNationality: '国籍 *',
      upgIdType: '证件类型 *',
      upgIdOptId: '身份证 (ID)',
      upgIdOptPassport: '护照 (Passport)',
      upgIdNo: '身份证 / 护照号 *',
      upgSecContact: '2. 联系与通讯地址',
      upgSecBank: '3. 银行账户资料（选填）',
      upgBankName: '银行名称',
      upgBankAcct: '银行账号',
      upgBankHint: '佣金打款与 CP58 报税在另一套独立系统中处理，此处可先留空。',
      viewDetail: '详情',
      orderDetailTitle: '订单详情',
      orderDate: '下单时间',
      orderStatus: '订单状态',
      statusPaid: '已支付',
      recipient: '收货人',
      deliveryAddr: '收货地址 / 自提点',
      orderItems: '商品明细',
      noItemsSnap: '该历史演示订单未记录商品明细快照。',
      errDob: '请选择出生日期',
      errAge18: '申请人须年满 18 周岁',
      errIdNo: '请输入您的身份证 / 护照号码',
      tabAddresses: '地址',
      tabSecurity: '修改个人密码',
      addAddrBtn: '+ 新增收货地址',
      editAddrBtn: '编辑',
      delAddrBtn: '删除',
      setDefaultBtn: '设为默认',
      defaultBadge: '默认地址',
      addrLabel: '地址标签（选填）',
      addrLabelPh: '例如：家里、公司',
      setAsDefault: '设为默认收货地址',
      addrSaved: '收货地址已保存',
      addrDeleted: '收货地址已删除',
      addrDefaultSet: '已设为默认收货地址',
      addrEmpty: '暂无已保存的收货地址，新增地址后结账更快捷。',
      savedAddrSelect: '选择已保存的收货地址',
      newAddrOpt: '使用其他新地址',
      changePwTitle: '修改个人密码',
      changePwLead: '定期更新密码有助于保障您的账号安全，新密码长度至少为 6 位。',
      curPw: '当前密码 *',
      newPw: '新密码 *',
      confirmPw: '确认新密码 *',
      changePwBtn: '确认修改密码',
      pwChanged: '密码修改成功',
      errCurPwWrong: '当前密码不正确',
      errPwMismatch: '两次输入的新密码不一致',
      errPwSame: '新密码不能与当前密码相同',
      downloadInvoice: '下载发票',
      invoiceDownloaded: '已下载订单 {no} 发票',
      rw_regular: "普通优惠券",
      rw_prp: "PRP 优惠券",
      rw_balance: "PRP 积分余额",
      rw_redeem: "兑换",
      rw_choice: "选择要兑换的 PRP 优惠券",
      rw_confirm: "确认兑换",
      rw_after: "兑换后余额",
      rw_short: "还差 {n} PRP",
      rw_choose: "请选择一张可兑换的优惠券。",
      rw_none: "当前余额不足，暂时没有可兑换的优惠券。",
      rw_done: "兑换成功，优惠券已存入 PRP 券包。",
      rw_failed: "兑换未能保存，请重试。",
      rw_rules: "演示兑换档位 · 自兑换日起 30 天内有效。",
      rw_wallet: "我的券包",
      rw_walletHint: "查看优惠券的使用门槛和有效期，在结算时选择抵扣。",
      rw_claimTitle: "有优惠码？",
      rw_prpEmpty: "还没有 PRP 优惠券，兑换积分后即可在这里查看。",
      rw_cancel: "取消",
      rw_voucher: "RM {n} PRP 抵用券",
      rw_ready: "可兑换",
      tabCoupons: '我的优惠券 ({n})',
      couponClaimPh: '输入优惠码（如 ELK50VIP、ELKEN2026）',
      couponClaimBtn: '领取',
      couponClaimHint: '演示优惠码：ELK50VIP（满 RM 400 减 RM 50）· ELKEN2026（满 RM 180 减 RM 20）',
      couponFilterAll: '全部',
      couponFilterAvail: '可使用',
      couponFilterUsed: '已使用',
      couponFilterExp: '已过期',
      couponStatusAvail: '可使用',
      couponStatusUsed: '已使用',
      couponStatusExp: '已过期',
      couponMinSpend: '满 {min} 可用',
      couponNoMin: '无门槛',
      couponMaxCap: '最高减 {max}',
      couponExpiry: '有效期至 {date}',
      couponCopyCode: '复制券码',
      couponCodeCopied: '已复制优惠码 {code}',
      couponUseNow: '去使用',
      couponEmpty: '该分类下暂无优惠券。',
      couponClaimed: '成功领取优惠券 {code}！',
      couponErrEmpty: '请输入优惠码',
      couponErrInvalid: '无效的优惠码（可试 ELK50VIP 或 ELKEN2026）',
      couponErrDup: '您已领取过该优惠券',
      couponSelect: '使用优惠券',
      couponNone: '不使用优惠券',
      couponDiscount: '优惠券抵扣'
    }
  };

  function T(key, vars) {
    var dict = I18N[S.lang] || I18N.en;
    var str = dict[key] != null ? dict[key] : (I18N.en[key] != null ? I18N.en[key] : key);
    if (str.indexOf('{demoCustomer}')!==-1){var demo=registry().find(function(a){return a.legacyCustomerId==='CON90001'||a.memberId==='CON90001';});str=str.replace('{demoCustomer}',demo?demo.memberId:'—');}
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
      });
    }
    return str;
  }

  // ---- helpers ----
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]; }); }
  function money(n) { return (sg?'S$ ':'RM ') + Number(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function load(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function normPhone(raw) {
    var s = String(raw || '').replace(/[\s\-()]/g, '');
    if (!s) return '';
    if (/^01\d+$/.test(s)) return '+60' + s.slice(1);
    if (/^601\d+$/.test(s)) return '+' + s;
    return s;
  }

  function validateMyPhone(raw) {
    var s = normPhone(raw);
    if (!s) return { valid: false, phone: '' };
    var ok = /^\+6011\d{8}$/.test(s) ||
             /^\+6010\d{7,8}$/.test(s) ||
             /^\+6015\d{7,8}$/.test(s) ||
             /^\+601[2346789]\d{7}$/.test(s);
    return { valid: ok, phone: s };
  }

  var PHONE_CODES = [
    { code: '+60', label: 'MY (+60)' },
    { code: '+65', label: 'SG (+65)' },
    { code: '+673', label: 'BN (+673)' },
    { code: '+62', label: 'ID (+62)' },
    { code: '+855', label: 'KH (+855)' },
    { code: '+852', label: 'HK (+852)' },
    { code: '+886', label: 'TW (+886)' },
    { code: '+86', label: 'CN (+86)' }
  ];

  function splitPhone(raw) {
    var s = String(raw || '').replace(/[\s\-()]/g, '');
    if (!s) return { code: '+60', num: '' };
    var matched = PHONE_CODES.slice().sort(function (a, b) { return b.code.length - a.code.length; }).filter(function (c) {
      return s.indexOf(c.code) === 0;
    })[0];
    if (matched) return { code: matched.code, num: s.slice(matched.code.length) };
    if (/^01\d+$/.test(s)) return { code: '+60', num: s.slice(1) };
    return { code: '+60', num: s.replace(/^\+/, '') };
  }

  function renderPhoneField(id, labelText, initialPhone) {
    var p = splitPhone(initialPhone);
    var opts = PHONE_CODES.map(function (c) {
      return '<option value="' + esc(c.code) + '"' + (c.code === p.code ? ' selected' : '') + '>' + esc(c.label) + '</option>';
    }).join('');
    return '<label>' + esc(labelText) +
      '<div class="ek-phone-group">' +
        '<select id="' + esc(id) + 'Code" aria-label="' + esc(labelText + ' · ' + T('dialCode')) + '">' + opts + '</select>' +
        '<input id="' + esc(id) + '" aria-label="' + esc(labelText) + '" type="tel" inputmode="tel" value="' + esc(p.num) + '" placeholder="123456789">' +
      '</div>' +
    '</label>';
  }

  function fillPhoneField(container, id, value) {
    var p = splitPhone(value);
    $('#' + id + 'Code', container).value = p.code;
    $('#' + id, container).value = p.num;
  }

  function readPhoneField(container, id) {
    var codeEl = $('#' + id + 'Code', container);
    var inpEl = $('#' + id, container);
    var code = codeEl ? codeEl.value : '+60';
    var raw = (inpEl ? inpEl.value : '').replace(/[\s\-()]/g, '');
    if (!raw) return { valid: false, phone: '' };
    if (raw.charAt(0) === '+') {
      if (raw.indexOf(code) !== 0) return { valid:false, phone:'' };
      raw = raw.slice(code.length);
    }
    if (code === '+60') {
      var local = raw;
      if (local.indexOf('60') === 0) local = local.slice(2);
      if (local.charAt(0) === '0') local = local.slice(1);
      return validateMyPhone('+60' + local);
    }
    var digits = raw.replace(/^0+/, '');
    var ok = /^\d{7,12}$/.test(digits);
    return { valid: ok, phone: code + digits };
  }

  var OP_COUNTRIES = [
    { name: 'Malaysia', code: '+60' },
    { name: 'Singapore', code: '+65' },
    { name: 'Brunei', code: '+673' },
    { name: 'Indonesia', code: '+62' },
    { name: 'Cambodia', code: '+855' },
    { name: 'Hong Kong, China', code: '+852' },
    { name: 'Taiwan, China', code: '+886' },
    { name: 'China', code: '+86' }
  ];

  function renderOpPhone(id, initialPhone) {
    var p = splitPhone(initialPhone);
    var curCountry = OP_COUNTRIES.filter(function (c) { return c.code === p.code; })[0] || OP_COUNTRIES[0];
    var opts = OP_COUNTRIES.map(function (c) {
      return '<option value="' + esc(c.code) + '"' + (c.code === curCountry.code ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
    return '<div class="ek-op-phone">' +
      '<select id="' + esc(id) + 'Code" aria-label="Country">' + opts + '</select>' +
      '<div class="ek-op-phone-num">' +
        '<span class="ek-op-prefix" id="' + esc(id) + 'Prefix">' + esc(curCountry.code) + '</span>' +
        '<input id="' + esc(id) + '" type="tel" inputmode="tel" value="' + esc(p.num) + '" placeholder="e.g. 127654321">' +
      '</div>' +
    '</div>';
  }

  function bindOpPhone(container, id) {
    var sel = $('#' + id + 'Code', container);
    var pref = $('#' + id + 'Prefix', container);
    if (sel && pref) {
      sel.addEventListener('change', function () { pref.textContent = sel.value; });
    }
  }

  function readOpPhone(container, id) {
    var inp = $('#' + id, container);
    if (!inp || !inp.value.trim()) return { empty: true, valid: false, phone: '' };
    var res = readPhoneField(container, id);
    return { empty: false, valid: res.valid, phone: res.phone };
  }

  function detectRegionFromAddr(state, postcode) {
    if (state === 'Sabah' || state === 'Sarawak' || state === 'W.P. Labuan') return 'EM';
    var pc = String(postcode || '').trim();
    if (/^(87|88|89|90|91|93|94|95|96|97|98)\d{3}$/.test(pc)) return 'EM';
    return 'WM';
  }

  function maskPhone(p) {
    if (!p || p.length < 7) return p || '';
    return p.slice(0, 5) + '***' + p.slice(-3);
  }
  function maskId(id) {
    if (!id || id.length < 5) return id || '';
    return id.slice(0, 3) + '****' + id.slice(-3);
  }
  function getRefFromUrl() {
    try { return (new URLSearchParams(location.search).get('ref') || '').trim().toUpperCase(); }
    catch (e) { return ''; }
  }

  var ICON = {
    cart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>'
  };

  // ---- state ----
  var savedLang = load('ek_site_lang', 'en');
  var S = {
    lang: (savedLang === 'bm' || savedLang === 'cn') ? savedLang : 'en',
    cart: readStoreCart(),
    member: load('ek_site_member', null)
  };
  // Guest checkout only: keep the referral when browsing away from the landing URL.
  // Store only the referral code, scoped to this site and browser tab, never address data.
  var checkoutRefKey = 'ek_checkout_ref:' + ROOT;
  function checkoutReferral() {
    if (S.member) return '';
    var explicit = getRefFromUrl();
    try {
      if (explicit) sessionStorage.setItem(checkoutRefKey, explicit);
      return explicit || sessionStorage.getItem(checkoutRefKey) || '';
    } catch (e) { return explicit; }
  }
  function clearCheckoutReferral() {
    try { sessionStorage.removeItem(checkoutRefKey); } catch (e) {}
  }
  if (!S.member) checkoutReferral(); else clearCheckoutReferral();
  // Local, same-origin prototype: a cart or language write must never republish a stale login.
  function saveMemberProfile() {
    var live = load('ek_site_member', null);
    if (live && S.member && live.id === S.member.id) save('ek_site_member', S.member);
  }
  function notifyIdentity(){document.dispatchEvent(new Event('elken:identity-changed'));}
  // The local storefront uses the same login as the website. No URL parameter grants a role.
  function memberShopEligible(member) {
    return !!(member && member.id && ['member','distributor'].includes(String(member.memberType || '').trim().toLowerCase()));
  }
  function canSeeBv() { return memberShopEligible(S.member); }

  // ---- member registry & orders (local demo persistence) ----
  var REG_KEY = 'ek_site_members';
  var ORD_KEY = 'ek_site_orders';
  var COUNTRIES = ['MALAYSIA', 'SINGAPORE', 'BRUNEI', 'INDONESIA', 'CAMBODIA', 'HONG KONG, CHINA', 'TAIWAN, CHINA'];

  // Customer numbers are business identifiers, persisted once; never derive them from contact data.
  function customerNumber(accounts){
    var used=new Set(accounts.map(function(a){return String(a.memberId);})), n;
    do { n=String(10000000000+Math.floor(Math.random()*90000000000)); } while(used.has(n));
    return n;
  }
  // Upgrade the local prototype's old Customer keys in place. Keep legacy login aliases and
  // patch only account-reference fields, never order numbers, personal details or product IDs.
  function normalizeCustomerNumbers(){
    var accounts=registry(), changed=false, aliases=new Map();
    accounts.forEach(function(a){
      if(a.memberType==='consumer' && a.memberId && !/^[1-9]\d{10}$/.test(String(a.memberId))){
        var old=String(a.memberId);a.legacyCustomerId=old;a.memberId=customerNumber(accounts);
        if(a.id===old)a.id=a.memberId;if(old==='CON90001'&&a.prpBalance==null)a.prpBalance=180;changed=true;
      }
      if(a.legacyCustomerId)aliases.set(a.legacyCustomerId,a.memberId);
    });
    if(!aliases.size)return;
    function patch(record,keys){var touched=false;if(record)keys.forEach(function(k){if(aliases.has(record[k])){record[k]=aliases.get(record[k]);touched=true;}});return touched;}
    var orderKeys=['memberId','beneficiaryId'];
    accounts.forEach(function(a){if(patch(a,['sponsor','pendingSponsorRef','pendingReferral']))changed=true;if(patch(a.registrationOrder,orderKeys))changed=true;});
    if(changed)localStorage.setItem(REG_KEY,JSON.stringify(accounts));
    var session=load('ek_site_member',null);if(patch(session,['id','memberId','sponsor']))save('ek_site_member',session);
    var orders=load(ORD_KEY,[]),ordersChanged=false;if(Array.isArray(orders))orders.forEach(function(o){if(patch(o,orderKeys))ordersChanged=true;});if(ordersChanged)save(ORD_KEY,orders);
    ['ek_demo_upgrade_application','ek_reg_login_flash'].forEach(function(k){var d;try{d=JSON.parse(sessionStorage.getItem(k));}catch(e){return;}if(patch(d,['consumerNo','id']))sessionStorage.setItem(k,JSON.stringify(d));});
    aliases.forEach(function(id,old){['ek_registration_basket:','ek_reg_payment:'].forEach(function(prefix){var key=prefix+old,value=load(key,null);if(value==null)return;if(localStorage.getItem(prefix+id)===null){if(prefix==='ek_reg_payment:')patch(value,['id']);localStorage.setItem(prefix+id,JSON.stringify(value));}localStorage.removeItem(key);});});
  }
  function registry() {
    var list = load(REG_KEY, null);
    if (!Array.isArray(list)) {
      list = [
        {
          name: 'Demo Distributor', email: 'demo@elken.com', phone: '+60123456789',
          password: 'demo123', memberId: 'ELK12345', memberType: 'distributor',
          level: 'Silver', pv: 1240, country: 'MALAYSIA', sponsor: '',
          addrLine1: 'No. 11, Jalan TP 5, Taman Perindustrian Sime UEP', addrLine2: '', postcode: '47600', city: 'Subang Jaya', state: 'Selangor',
          address: 'No. 11, Jalan TP 5, Taman Perindustrian Sime UEP, 47600 Subang Jaya, Selangor'
        },
        {
          name: 'Demo Customer', email: 'consumer@elken.com', phone: '+60198765432',
          password: 'demo123', memberId: 'CON90001', memberType: 'consumer',
          level: 'Customer', pv: 0, country: 'MALAYSIA', sponsor: 'ELK12345',
          addrLine1: 'Level 8, Bangsar South Tower', addrLine2: 'Jalan Kerinchi', postcode: '59200', city: 'Kuala Lumpur', state: 'W.P. Kuala Lumpur',
          address: 'Level 8, Bangsar South Tower, Jalan Kerinchi, 59200 Kuala Lumpur, W.P. Kuala Lumpur'
        }
      ];
      save(REG_KEY, list);
    }
    // Add the second local test consumer to existing demo registries as well.
    // Never reset an existing account, including one that has since upgraded.
    if (!list.some(function (acc) { return acc.memberId === 'CON90002' || acc.legacyCustomerId === 'CON90002'; })) {
      list.push({
        memberId: 'CON90002', memberType: 'consumer', level: 'Customer',
        name: 'Upgrade Demo 02', password: 'demo123', email: 'upgrade02@example.invalid',
        phone: '+601100000002', pv: 0, sponsor: 'ELK12345', country: 'Malaysia', nationality: 'Malaysia',
        idType: 'ID', idNumber: 'DEMO-UPGRADE-02', dob: '1995-01-01',
        addrLine1: 'Demo Address 02', addrLine2: '', postcode: '45000',
        city: 'Kuala Selangor', state: 'Selangor', address: 'Demo Address 02, 45000 Kuala Selangor, Selangor'
      });
      save(REG_KEY, list);
    }
    return list;
  }
  function ordersList() {
    var list = load(ORD_KEY, null);
    var orders = Array.isArray(list) ? list : [];
    var account = S.member && registry().find(function(a){return a.memberId===S.member.id;});
    var enrolment = account && account.registrationOrder;
    if(enrolment && !orders.some(function(o){return o.orderNo===enrolment.orderNo;})) orders = [enrolment].concat(orders);
    return orders;
  }
  function genMemberId(type) {
    if(type==='consumer')return customerNumber(registry());
    return 'ELK' + String(Date.now()).slice(-5) + String(Math.floor(Math.random() * 90) + 10);
  }
  function genOrderNo() {
    return 'MY' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + String(Math.floor(Math.random() * 9000) + 1000);
  }
  function checkDuplicate(phoneRaw, emailRaw) {
    var phone = normPhone(phoneRaw);
    var email = String(emailRaw || '').trim().toLowerCase();
    if (!phone && !email) return { exists: false };
    var acc = registry().filter(function (a) {
      var aPhone = normPhone(a.phone);
      var aEmail = String(a.email || '').trim().toLowerCase();
      return (phone && aPhone && aPhone === phone) || (email && aEmail && aEmail === email);
    })[0];
    if (!acc) return { exists: false };
    return {
      exists: true,
      acc: acc,
      memberType: acc.memberType || 'distributor',
      maskedMemberId: maskId(acc.memberId),
      maskedPhone: maskPhone(acc.phone || phone)
    };
  }
  var ADDR_SLOTS=['Permanent','Correspondence','Shipping 1','Shipping 2'];
  function shippingSlot(slot){return slot==='Shipping 1'||slot==='Shipping 2';}
  function legacyDeliveryAddresses(acc){return (Array.isArray(acc.addresses)?acc.addresses:[]).filter(function(a){return a&&a.addrLine1&&!/^ADDR-INIT-/.test(a.id||'');});}
  function addressBook(acc){
    if(acc.addressBook)return acc.addressBook;
    var book={},rest=[];
    // Keep the old list intact. Never silently lock an unconfirmed profile/home address.
    legacyDeliveryAddresses(acc).forEach(function(a){var slot=ADDR_SLOTS.find(function(s){return s.toLowerCase()===String(a.label||'').trim().toLowerCase();});if(slot&&!book[slot])book[slot]=Object.assign({},a,{id:slot,label:slot});else rest.push(a);});
    rest.sort(function(a,b){return Number(!!b.isDefault)-Number(!!a.isDefault);});
    ADDR_SLOTS.filter(shippingSlot).forEach(function(s){if(!book[s]&&rest.length)book[s]=Object.assign({},rest.shift(),{id:s,label:s});});
    return book;
  }
  function currentAddressAccount(){var m=S.member;return m&&(registry().find(function(a){return a.memberId===m.id;})||m);}
  function addressCards(acc){
    var book=addressBook(acc),cn=['永久地址','通讯地址','配送地址 1','配送地址 2'],bm=['Alamat tetap','Surat-menyurat','Penghantaran 1','Penghantaran 2'];
    var note=regCopy('Permanent and correspondence addresses cannot be changed after the first save.','Alamat tetap dan surat-menyurat tidak boleh diubah selepas disimpan.','永久地址与通讯地址首次保存后不可修改。');
    return '<p class="ua-note">'+esc(note)+'</p><div class="ua-address-grid">'+ADDR_SLOTS.map(function(slot,i){
      var a=book[slot],fixed=!shippingSlot(slot),locked=fixed&&!!a,title=regCopy(slot,bm[i],cn[i]);
      var status=locked?regCopy('Read only','Baca sahaja','只读'):a?regCopy('Editable','Boleh disunting','可编辑'):regCopy('Not filled in','Belum diisi','待填写');
      var action=a?T('editAddrBtn'):fixed?regCopy('Fill in address','Isi alamat','填写地址'):regCopy('Add address','Tambah alamat','添加地址');
      var detail=a?'<p><b>'+esc(a.recipName||'')+'</b><br>'+[a.addrLine1,a.addrLine2,a.addrLine3,a.addrLine4,[a.postcode,a.city].filter(Boolean).join(' '),a.state,a.country].filter(Boolean).map(esc).join('<br>')+'</p>':fixed?'<p>'+esc(regCopy('Locked after saving','Dikunci selepas disimpan','首次保存后锁定'))+'</p>':'';
      return '<section class="ua-panel ua-address"><div class="ua-section-head"><h2>'+esc(title)+(fixed?' <sup>*</sup>':'')+'</h2><span class="ua-state">'+esc(status)+'</span></div>'+(title===slot?'':'<small>'+esc(slot)+'</small>')+detail+(locked?'':'<button type="button" class="ua-outline" data-address-slot="'+esc(slot)+'" aria-label="'+esc(action+' · '+title)+'">'+esc(action)+'</button>')+'</section>';
    }).join('')+'</div>';
  }

  var PROMO_CODES = {
    ELK50VIP: { code: 'ELK50VIP', title: 'RM 50 Off VIP Voucher', type: 'fixed', value: 50, minSpend: 400, expiry: '2026-12-31' },
    ELKEN2026: { code: 'ELKEN2026', title: 'RM 20 Off 2026 Promo', type: 'fixed', value: 20, minSpend: 180, expiry: '2026-12-31' }
  };
  function isCouponExpired(c) {
    if (!c || !c.expiry) return false;
    var exp = new Date(c.expiry + 'T23:59:59');
    return !isNaN(exp.getTime()) && Date.now() > exp.getTime();
  }
  function ensureMemberCoupons(acc) {
    if (!acc) return [];
    if (!Array.isArray(acc.coupons)) {
      acc.coupons = [
        { id: 'CPN-WEL-15', code: 'ELKWELCOME15', title: 'RM 15 Welcome Voucher', type: 'fixed', value: 15, minSpend: 150, expiry: '2026-12-31', status: 'available' },
        { id: 'CPN-HLT-30', code: 'ELKHEALTH30', title: 'RM 30 Wellness Voucher', type: 'fixed', value: 30, minSpend: 300, expiry: '2026-12-31', status: 'available' },
        { id: 'CPN-PCT-10', code: 'ELK10PCT', title: '10% Off Member Privilege', type: 'percent', value: 10, maxDiscount: 50, minSpend: 200, expiry: '2026-12-31', status: 'available' },
        { id: 'CPN-SMP-10', code: 'ELKSAMPLE10', title: 'RM 10 First Order Voucher', type: 'fixed', value: 10, minSpend: 100, expiry: '2026-12-31', status: 'used', usedAt: '2026-01-15T08:00:00Z' },
        { id: 'CPN-EXP-25', code: 'ELKNY2025', title: 'RM 25 New Year Voucher', type: 'fixed', value: 25, minSpend: 200, expiry: '2025-02-28', status: 'expired' }
      ];
    }
    return acc.coupons;
  }
  function calcCouponDiscount(coupon, subtotal) {
    if (!coupon || coupon.status !== 'available' || isCouponExpired(coupon)) return 0;
    if (subtotal < (coupon.minSpend || 0)) return 0;
    var disc = 0;
    if (coupon.type === 'percent') {
      disc = subtotal * ((coupon.value || 0) / 100);
      if (coupon.maxDiscount) disc = Math.min(disc, coupon.maxDiscount);
    } else {
      disc = coupon.value || 0;
    }
    return Math.min(subtotal, Math.round(disc * 100) / 100);
  }
  function resolveOrderItems(ord) {
    var itemList = (Array.isArray(ord.items) && ord.items.length) ? ord.items : [];
    if (!itemList.length && PRODUCTS.length) {
      var targetAmt = Number(ord.subtotal != null ? ord.subtotal : ord.totalPaid) || 0;
      var matched = PRODUCTS.filter(function (p) {
        var u = p.dealer != null ? p.dealer : p.retail;
        return u != null && Math.abs(u - targetAmt) < 1;
      })[0];
      if (matched) {
        itemList = [{ id: matched.id, name: matched.name, image: matched.image || '', qty: 1, unitPrice: matched.dealer != null ? matched.dealer : matched.retail, pv: matched.pv || 0 }];
      } else {
        var p0 = PRODUCTS.filter(function (p) { return (p.dealer != null || p.retail != null); })[0] || PRODUCTS[0];
        var u0 = (p0 && (p0.dealer != null ? p0.dealer : p0.retail)) || targetAmt;
        var q0 = u0 > 0 ? Math.max(1, Math.round(targetAmt / u0)) : 1;
        itemList = [{ id: p0 ? p0.id : 'ITEM', name: p0 ? p0.name : 'Elken Product', image: p0 ? (p0.image || '') : '', qty: q0, unitPrice: q0 ? (targetAmt / q0) : targetAmt, pv: p0 ? (p0.pv || 0) : 0 }];
      }
    }
    return itemList;
  }
  function downloadOrderInvoice(ord, member, isConsumer) {
    var m = member || {};
    var showBv = !isConsumer && !ord.purchasedAsConsumer;
    var itemList = resolveOrderItems(ord);
    var invNo = 'INV-' + ord.orderNo;
    var dt = ord.createdAt ? new Date(ord.createdAt).toLocaleString('en-MY') : new Date().toLocaleString('en-MY');
    var recName = ord.recipName || m.name || '';
    var recPhone = ord.recipPhone || m.phone || '';
    var recAddr = ord.addr || (ord.deliveryMethod === 'home_delivery' ? (m.address || '') : (ord.deliveryLabel || ''));
    var subVal = ord.subtotal != null ? ord.subtotal : ord.totalPaid;
    var shipVal = ord.shippingFee != null ? ord.shippingFee : 0;
    var rowsHtml = itemList.map(function (it, idx) {
      var qty = it.qty || 1;
      var unit = it.unitPrice || 0;
      var lineTotal = unit * qty;
      var pObj = prod(it.id) || {};
      var bvCell = showBv ? ('<td style="text-align:right">' + ((it.pv || pObj.pv || 0) * qty) + ' BV</td>') : '';
      return '<tr><td>' + (idx + 1) + '</td><td><b>' + esc(it.name) + '</b></td><td style="text-align:center">' + qty + '</td><td style="text-align:right">' + esc(money(unit)) + '</td>' + bvCell + '<td style="text-align:right"><b>' + esc(money(lineTotal)) + '</b></td></tr>';
    }).join('');
    var html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(invNo) + '</title>' +
      '<style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#0F172A;margin:0;padding:32px;background:#F8FAFC}' +
      '.inv{max-width:780px;margin:0 auto;background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:32px}' +
      '.inv-head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0B3553;padding-bottom:18px;margin-bottom:20px}' +
      '.inv-brand h1{margin:0;font-size:20px;color:#0B3553}.inv-brand p{margin:4px 0 0;font-size:12px;color:#64748B}' +
      '.inv-title{text-align:right}.inv-title h2{margin:0;font-size:22px;color:#9F1239;letter-spacing:.04em}.inv-title p{margin:4px 0 0;font-size:12px;color:#475569}' +
      '.inv-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:22px;font-size:12.5px;line-height:1.55}' +
      '.inv-box{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:12px 14px}' +
      '.inv-box h4{margin:0 0 6px;font-size:11px;text-transform:uppercase;color:#64748B;letter-spacing:.04em}' +
      'table{width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:18px}' +
      'th{background:#0B3553;color:#fff;padding:9px 10px;text-align:left;font-size:11.5px;text-transform:uppercase}' +
      'td{padding:10px;border-bottom:1px solid #E2E8F0}' +
      '.inv-totals{width:320px;margin-left:auto;font-size:13px}' +
      '.inv-trow{display:flex;justify-content:space-between;padding:5px 0}' +
      '.inv-trow.grand{border-top:2px solid #0B3553;margin-top:6px;padding-top:9px;font-size:15px;font-weight:700;color:#0B3553}' +
      '.inv-foot{margin-top:24px;padding-top:14px;border-top:1px dashed #CBD5E1;font-size:11.5px;color:#64748B;display:flex;justify-content:space-between;align-items:center}' +
      '.print-btn{background:#0B3553;color:#fff;border:0;border-radius:6px;padding:8px 16px;font-size:12.5px;font-weight:600;cursor:pointer}' +
      '@media print{body{background:#fff;padding:0}.inv{border:0;padding:0}.print-btn{display:none}}</style></head><body>' +
      '<div class="inv">' +
        '<div class="inv-head">' +
          '<div class="inv-brand"><h1>ELKEN SDN. BHD. (AJL 93727)</h1><p>Bangunan Elken, No. 20, Jalan 1/137C, Batu 5, Jalan Klang Lama, 58200 Kuala Lumpur</p></div>' +
          '<div class="inv-title"><h2>OFFICIAL INVOICE</h2><p><b>' + esc(invNo) + '</b><br>Order: ' + esc(ord.orderNo) + '</p></div>' +
        '</div>' +
        '<div class="inv-grid">' +
          '<div class="inv-box"><h4>Bill To / Member</h4><b>' + esc(m.name || recName) + '</b><br>Member ID: ' + esc(ord.memberId || m.id || '-') + '<br>Phone: ' + esc(m.phone || recPhone || '-') + '<br>Email: ' + esc(m.email || '-') + '</div>' +
          '<div class="inv-box"><h4>Order &amp; Delivery</h4>Date: ' + esc(dt) + '<br>Status: <b>Paid</b><br>Payment: ' + esc(ord.paymentLabel || '—') + '<br>Delivery: ' + esc(ord.deliveryLabel || ord.deliveryMethod || '-') + (recAddr ? '<br>Address: ' + esc(recAddr) : '') + '</div>' +
        '</div>' +
        '<table><thead><tr><th>#</th><th>Product</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit Price</th>' + (showBv ? '<th style="text-align:right">BV</th>' : '') + '<th style="text-align:right">Amount</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
        '<div class="inv-totals">' +
          '<div class="inv-trow"><span>Subtotal</span><b>' + esc(money(subVal)) + '</b></div>' +
          (ord.couponDiscount > 0 ? '<div class="inv-trow" style="color:#047857"><span>Coupon Discount' + (ord.couponCode ? ' (' + esc(ord.couponCode) + ')' : '') + '</span><b>-' + esc(money(ord.couponDiscount)) + '</b></div>' : '') +
          '<div class="inv-trow"><span>Shipping Fee</span><b>' + esc(shipVal === 0 ? 'FREE (RM 0.00)' : money(shipVal)) + '</b></div>' +
          (showBv ? '<div class="inv-trow"><span>BV Credited</span><b>+' + (ord.totalPv || 0).toLocaleString() + ' BV</b></div>' : '') +
          '<div class="inv-trow grand"><span>Total Paid</span><span>' + esc(money(ord.totalPaid)) + '</span></div>' +
        '</div>' +
        '<div class="inv-foot"><span>Prices are inclusive of SST (where applicable). Computer-generated invoice.</span><button class="print-btn" onclick="window.print()">Print / Save as PDF</button></div>' +
      '</div></body></html>';
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'Invoice_' + ord.orderNo + '.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function signIn(acc) {
    clearCheckoutReferral();
    var book = addressBook(acc);
    var coupons = ensureMemberCoupons(acc);
    S.member = {
      name: acc.name,
      id: acc.memberId,
      email: acc.email,
      phone: acc.phone || '',
      memberType: acc.memberType || 'consumer',
      level: acc.level || (memberShopEligible({id:acc.memberId,memberType:acc.memberType}) ? 'Member' : 'Customer'),
      pv: acc.pv || 0,
      sponsor: acc.sponsor || '',
      country: acc.country || 'MALAYSIA',
      addrLine1: acc.addrLine1 || acc.address || '',
      addrLine2: acc.addrLine2 || '',
      addrLine3: acc.addrLine3 || '',
      addrLine4: acc.addrLine4 || '',
      postcode: acc.postcode || '',
      city: acc.city || '',
      state: acc.state || 'W.P. Kuala Lumpur',
      address: acc.address || '',
      addressBook: book,
      prpBalance: prpPoints(acc),
      coupons: coupons
    };
    save('ek_site_member',S.member); S.cart=readStoreCart(S.member); updateBadges(); updateMemberUI(); notifyIdentity();
    if (drawer && drawer.classList.contains('is-open')) renderDrawerBody();
    if ($('#ekUpgradeRoot')) renderUpgradePage();
    if ($('#ekAccountRoot')) renderAccountPage();
  }
  function prod(id) {var p=storeItems.get(id);return p && (!p.memberOnly || memberShopEligible(S.member)) ? p : null;}
  function cartCount() { return S.cart.reduce(function (n, x) { return n + x.qty; }, 0); }
  function cartUnitPrice(p, member) {
    if (!p) return null;
    return memberShopEligible(member) && p.dealer != null ? p.dealer : p.retail;
  }
  function cartTotals() {
    var total = 0, pv = 0, complete = true;
    var items = S.cart.map(function (x) {
      var p = prod(x.id), unit = cartUnitPrice(p, S.member);
      if (unit == null) complete = false; else total += unit * x.qty;
      if (p) pv += (p.pv || 0) * x.qty;
      return {id:x.id, name:p ? p.name : x.id, image:p && p.image || '', qty:x.qty, unitPrice:unit, retailUnitPrice:p ? p.retail : null, pv:canSeeBv() && p ? (p.pv || 0) : 0};
    });
    return { total: total, pv: pv, complete: complete, items: items };
  }
  function calcShipping(subtotal, region, deliveryMethod) {
    if (deliveryMethod === 'stockist_pickup' || deliveryMethod === 'center_pickup') return 0;
    if (subtotal >= 190) return 0;
    return region === 'EM' ? 15 : 5;
  }
  function addToCart(id, qty) {
    qty = qty || 1;
    var p = prod(id);
    if (!p) return;
    var found = S.cart.filter(function (x) { return x.id === id; })[0];
    if (found) found.qty += qty; else S.cart.push({ id: id, qty: qty });
    persistStoreCart(); updateBadges(); toast(T('addedToCart'));
  }
  function setQty(id, qty) {
    qty = Math.max(0, qty);
    if (qty === 0) { S.cart = S.cart.filter(function (x) { return x.id !== id; }); }
    else { var f = S.cart.filter(function (x) { return x.id === id; })[0]; if (f) f.qty = qty; }
    persistStoreCart(); updateBadges(); renderDrawerBody();
  }

  // ---- match current page to a product ----
  function currentProduct() {
    // Match the prototype SKU even when the public website moved its product page.
    var catalogPath = document.querySelector('meta[name="elken-catalog-path"]');
    var here = catalogPath ? catalogPath.content : (location.pathname.indexOf(ROOT) === 0 ? location.pathname.slice(ROOT.length) : location.pathname.replace(/^\//, ''));
    if (!here || /\/$/.test(here)) here += 'index.html';
    var match = PRODUCTS.filter(function (p) {
      if (!p.path) return false;
      var pp = p.path.replace(/^\//, '');
      return here === pp || here.replace(/index\.html$/, '') === pp.replace(/index\.html$/, '');
    })[0];
    return match || null;
  }

  // ---- restore hidden commerce widgets on product pages ----
  function restoreCommerce() {
    var st = document.createElement('style');
    st.setAttribute('data-site-shop-restore', '');
    st.textContent = 'body:not(.elementor-editor-active) .ek-ecom{display:revert!important}' +
      'body:not(.elementor-editor-active) .ek-line__price{display:revert!important}';
    document.head.appendChild(st);

    if(isShopSide())return;
    var current=currentProduct();
    $$('a[data-ek-buy-sku], a.elementor-button').forEach(function(el){
      if(el.hasAttribute('data-ek-no-buy')&&!el.dataset.ekBuySku)return;
      if(!el.dataset.ekBuySku&&!/^buy now(?:\s*\([^)]*\))?$/i.test(el.textContent.trim()))return;
      var p=el.dataset.ekBuySku ? prod(el.dataset.ekBuySku) : current;
      if(!p){el.hidden=true;el.style.setProperty('display','none','important');el.removeAttribute('href');return;}
      if(el.hasAttribute('data-ek-no-buy')){el.hidden=false;el.style.removeProperty('display');el.removeAttribute('aria-hidden');el.removeAttribute('data-ek-no-buy');}
      el.href=productHref(p.id);el.target='_blank';el.rel='noopener noreferrer';el.setAttribute('data-ek-shop','1');
      if (!p.pv || el.getAttribute('data-ek-pv')) return;
      el.setAttribute('data-ek-pv', '1');
      var badge = document.createElement('span');
      badge.className = 'ek-site-buynow-pv';
      badge.textContent = p.pv + ' BV';
      if (!canSeeBv()) badge.style.display = 'none';
      if (el.parentNode) el.parentNode.insertBefore(badge, el.nextSibling);
    });
  }

  // ---- language switcher + header cart & member icon ----
  function setLanguage(lang) {
    if (lang !== 'en' && lang !== 'bm' && lang !== 'cn') return;
    S.lang = lang;
    save('ek_site_lang',lang);
    $$('.ek-site-lang__select').forEach(function (select) {
      select.value = lang;
      select.setAttribute('aria-label', headerLanguageLabel(lang));
    });
    updateMemberUI();
    if (drawer && drawer.classList.contains('is-open')) renderDrawerBody();
    if ($('#ekAccountRoot')) renderAccountPage();
    if ($('#directMember')) document.dispatchEvent(new Event('elken:enrolment-language'));
    toast(T('langChanged'));
  }

  function headerLanguageLabel(lang) {
    return lang === 'cn' ? '选择语言' : lang === 'bm' ? 'Pilih bahasa' : 'Select language';
  }

  function wpHomeHref(){
    var mount=$('#ekn-mount[data-wp-root]');
    return mount ? new URL(mount.dataset.wpRoot,document.baseURI).href : new URL(asset(''),location.href).href;
  }
  function isLibrary(){return !!$('#ekLibrary');}
  function isShopSide(){return isLibrary() || !!$('#ekStoreRoot, #ekProductRoot, #ekCheckoutRoot, #ekn-mount[data-section="shop"]') || location.pathname.indexOf(asset('shop/'))===0;}
  function shopHomeHref(){
    var mount=$('#ekn-mount[data-shop-url]');
    var base=mount ? new URL(mount.dataset.shopUrl,wpHomeHref()) : new URL(storeHref(),location.href);
    if(!base.pathname.endsWith('/')) base.pathname+='/';
    return base.href;
  }
  function productHref(sku){var u=new URL('product.html',shopHomeHref());u.searchParams.set('sku',sku);return u.href;}
  function shopAccountHref(){return new URL('account/',shopHomeHref()).href;}
  function accountMenuTitle(){ return S.lang==='cn'?'我的账户':S.lang==='bm'?'Akaun Saya':'My Account'; }
  function endSharedSession(){
    // Route by the page where Sign out was clicked, not by login/referral history.
    // Other tabs only clear their shared session; they do not take this navigation.
    var home=isShopSide()?shopHomeHref():wpHomeHref();
    try{sessionStorage.removeItem('ek_demo_upgrade_application');}catch(e){}
    S.member=null;save('ek_site_member',null);acctTab='overview';
    notifyIdentity();replacePage(home);
  }
  function buildAccountMenu(button){
    var wrap=document.createElement('div');wrap.className='ek-account-slot';wrap.appendChild(button);
    var menu=document.createElement('div');menu.id='ekHeaderAccountMenu';menu.className='ek-account-menu';menu.hidden=true;menu.setAttribute('role','menu');wrap.appendChild(menu);
    var account=document.createElement('a'),out=document.createElement('button'),login=document.createElement('button'),join=document.createElement('a');
    out.type=login.type='button';account.href=market.href(shopAccountHref());
    [account,out,login,join].forEach(function(el){el.tabIndex=-1;el.setAttribute('role','menuitem');});
    var previousRole=null;
    function usesMenu(){return !!S.member || isShopSide();}
    function items(){return S.member?[account,out]:[login,join];}
    function close(restore){var open=!menu.hidden;menu.hidden=true;if(usesMenu())button.setAttribute('aria-expanded','false');if(open&&restore)button.focus();}
    function show(last){if(!usesMenu())return;menu.hidden=false;button.setAttribute('aria-expanded','true');items()[last?1:0].focus();}
    button._toggleAccount=function(){if(menu.hidden)show(false);else close(true);};
    button._refreshAccount=function(){
      var role=S.member?'signed':'guest';
      if(role!==previousRole){close(menu.contains(document.activeElement));menu.replaceChildren(...items());previousRole=role;}
      account.textContent=accountMenuTitle();out.textContent=T('signOut');login.textContent=T('signInBtn');join.textContent=T('regAccount');if(!S.member&&isShopSide())join.href=registrationHref(false);
      menu.setAttribute('aria-label',accountMenuTitle());button.title=usesMenu()?accountMenuTitle():T('signInBtn');button.setAttribute('aria-label',button.title);
      button.setAttribute('aria-haspopup',usesMenu()?'menu':'dialog');if(usesMenu()){button.setAttribute('aria-controls',menu.id);button.setAttribute('aria-expanded',String(!menu.hidden));}else{button.removeAttribute('aria-controls');button.removeAttribute('aria-expanded');}
    };
    button.addEventListener('keydown',function(e){if(usesMenu()&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();show(e.key==='ArrowUp');}});
    menu.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){var opts=items();e.preventDefault();(e.key==='Home'?opts[0]:e.key==='End'?opts[1]:document.activeElement===opts[0]?opts[1]:opts[0]).focus();}else if(e.key==='Tab'){close(true);}});
    login.addEventListener('click',function(){close(true);openLogin();});
    out.addEventListener('click',function(){close(true);endSharedSession();});
    [account,join].forEach(function(link){link.addEventListener('click',function(){close(false);});});
    document.addEventListener('click',function(e){if(!wrap.contains(e.target))close(false);});
    document.addEventListener('focusin',function(e){if(!wrap.contains(e.target))close(false);});
    window.addEventListener('pagehide',function(){close(false);});
    return wrap;
  }
  function injectHeaderCart() {
    var icons = $('.ekn-icons');
    if (!icons) return;
    var burger = $('.ekn-burger', icons);
    var storeHeader = isLibrary() || !!document.querySelector('#ekStoreRoot, #ekn-mount[data-section="shop"]');
    // Strip theme-preview placeholders; these actions belong to the real shared controls.
    icons.querySelectorAll('[data-soon][aria-label^="Account"], [data-soon][aria-label^="Cart"]').forEach(function(x){x.remove();});

    if (!$('.ek-site-lang', icons)) {
      var langBox = document.createElement('div');
      langBox.className = 'ek-site-lang';
      var select = document.createElement('select');
      select.className = 'ek-site-lang__select';
      select.setAttribute('aria-label', headerLanguageLabel(S.lang));
      select.innerHTML = '<option value="en" lang="en" aria-label="English">EN</option>' +
        '<option value="bm" lang="ms" aria-label="Bahasa Malaysia">BM</option>' +
        '<option value="cn" lang="zh-Hans" aria-label="简体中文">CN</option>';
      select.value = S.lang;
      select.addEventListener('change', function () { setLanguage(select.value); });
      langBox.appendChild(select);
      if (burger) icons.insertBefore(langBox, burger); else icons.appendChild(langBox);
    }

    if (!$('.ek-site-member', icons)) {
      var member = document.createElement('button');
      member.type = 'button';
      member.className = 'ekn-icon ek-site-member';
      member.setAttribute('aria-label', S.member ? T('acctCenter') : T('joinSignIn'));
      member.innerHTML = ICON.user;
      member.addEventListener('click', function (e) {
        e.stopPropagation();
        syncPeerState();
        if (S.member || isShopSide()) member._toggleAccount();
        else openLogin();
      });
      var entry=buildAccountMenu(member);
      if (burger) icons.insertBefore(entry, burger); else icons.appendChild(entry);
    }

    var oldCart=$('.ek-site-cart',icons);if(oldCart)oldCart.remove();
    if (!storeHeader || $('#ekAccountRoot') || $('#ekUpgradeRoot') || $('#directMember') || $('.ek-floating-cart')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ek-site-cart ek-floating-cart';
    btn.setAttribute('aria-haspopup','dialog');
    btn.setAttribute('aria-expanded','false');
    btn.setAttribute('aria-label', T('cart'));
    btn.title = T('cart');
    btn.innerHTML = ICON.cart + '<span class="ek-site-cart__badge" id="ekSiteCartBadge">0</span>';
    btn.addEventListener('click', function (e) { e.stopPropagation(); openDrawer(btn); });
    document.body.appendChild(btn);
  }

  function updateBadges() {
    var n = cartCount();
    $$('.ek-site-cart__badge').forEach(function (b) { b.textContent = n; b.style.display = n ? '' : 'none'; });
  }

  // ---- overlay scroll lock ----
  var lockPad = '';
  function syncScrollLock() {
    var any = !!$('.ek-site-modal') || !!$('.ek-site-drawer.is-open');
    var html = document.documentElement;
    if (any) {
      if (!document.body.classList.contains('ek-site-locked')) {
        lockPad = document.body.style.paddingRight || '';
        var sw = window.innerWidth - html.clientWidth;
        if (sw > 0) document.body.style.paddingRight = sw + 'px';
        document.body.classList.add('ek-site-locked');
        html.classList.add('ek-site-locked');
      }
    } else if (document.body.classList.contains('ek-site-locked')) {
      document.body.classList.remove('ek-site-locked');
      html.classList.remove('ek-site-locked');
      document.body.style.paddingRight = lockPad;
    }
  }
  function closeModal(w) {
    if (!w) return;
    if (w.parentNode) w.parentNode.removeChild(w);
    if (w._onDismiss) w._onDismiss();
    syncScrollLock();
    if(w._loginOpener && w._loginOpener.isConnected) w._loginOpener.focus();
  }
  document.addEventListener('keydown', function (e) {
    if ((e.key || '').toLowerCase() !== 'escape') return;
    var m = $('.ek-site-modal');
    if (m) { closeModal(m); return; }
    if (drawer && drawer.classList.contains('is-open')) closeDrawer();
  });

  // ---- drawer ----
  var drawer = null;
  function ensureDrawer() {
    if (drawer) return drawer;
    drawer = document.createElement('div');
    drawer.className = 'ek-site-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML =
      '<div class="ek-site-drawer__ov"></div>' +
      '<aside class="ek-site-drawer__panel">' +
        '<div class="ek-site-drawer__head"><h3>' + esc(T('yourCart')) + '</h3><button class="ek-site-drawer__x" aria-label="Close">' + ICON.close + '</button></div>' +
        '<div class="ek-site-drawer__body"></div>' +
        '<div class="ek-site-drawer__foot"></div>' +
      '</aside>';
    document.body.appendChild(drawer);
    $('.ek-site-drawer__ov', drawer).addEventListener('click', closeDrawer);
    $('.ek-site-drawer__x', drawer).addEventListener('click', closeDrawer);
    return drawer;
  }
  var cartOpener=null;
  function openDrawer(opener) {
    var d = ensureDrawer(); renderDrawerBody();
    d.classList.add('is-open'); d.setAttribute('aria-hidden', 'false');d.inert=false;
    var panel=$('.ek-site-drawer__panel',d);panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',T('yourCart'));
    var fab=$('.ek-floating-cart');if(fab)fab.setAttribute('aria-expanded','true');
    if(opener===fab&&fab){cartOpener=fab;$('.ek-site-drawer__x',d).focus();}
    syncScrollLock();
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true');drawer.inert=true;
    var fab=$('.ek-floating-cart');if(fab)fab.setAttribute('aria-expanded','false');
    syncScrollLock();if(cartOpener && !$('.ek-site-modal'))cartOpener.focus();cartOpener=null;
  }
  function renderDrawerBody() {
    var d = ensureDrawer();
    var h3 = $('.ek-site-drawer__head h3', d);
    if (h3) h3.textContent = T('yourCart');
    var body = $('.ek-site-drawer__body', d);
    var foot = $('.ek-site-drawer__foot', d);
    if (!S.cart.length) {
      body.innerHTML = '<div class="ek-site-empty">' + ICON.bag + '<p>' + esc(T('cartEmpty')) + '</p><span>' + esc(T('cartEmptySub')) + '</span></div>';
      foot.innerHTML = '';
      return;
    }
    var rows = S.cart.map(function (x) {
      var p = prod(x.id);
      if (!p) return '';
      var unit = cartUnitPrice(p, S.member);
      var priceLabel = T(canSeeBv() && p.dealer != null ? 'cartMember' : 'cartRetail');
      return '<div class="ek-site-item">' +
        '<div class="ek-site-item__img">' + (p.image ? '<img src="' + esc(asset(p.image)) + '" alt="">' : '') + '</div>' +
        '<div class="ek-site-item__info">' +
          '<div class="ek-site-item__name">' + esc(p.name) + '</div>' +
          '<div class="ek-site-item__price">' + (unit != null ? esc(priceLabel) + ': ' + money(unit) : esc(T('priceOnReqShort'))) + (canSeeBv() && p.pv ? ' · ' + p.pv + ' BV' : '') + '</div>' +
          '<div class="ek-site-item__qty">' +
            '<button type="button" data-qty="dec" data-id="' + esc(p.id) + '" aria-label="Decrease">' + ICON.minus + '</button>' +
            '<span>' + x.qty + '</span>' +
            '<button type="button" data-qty="inc" data-id="' + esc(p.id) + '" aria-label="Increase">' + ICON.plus + '</button>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="ek-site-item__rm" data-rm="' + esc(p.id) + '" aria-label="Remove">' + ICON.trash + '</button>' +
      '</div>';
    }).join('');
    body.innerHTML = rows;
    var t = cartTotals();
    var freeGap = Math.max(0, 190 - t.total);
    var sgDelivery=regCopy('Singapore demo · Checkout and delivery are not enabled.','Demo Singapura · Pembayaran dan penghantaran belum tersedia.','新加坡演示 · 尚未开放结账及配送。');
    foot.innerHTML =
      '<div class="ek-site-sum"><span>' + esc(T('subtotal')) + '</span><b>' + (t.complete ? money(t.total) : esc(T('priceOnReqShort'))) + '</b></div>' +
      (canSeeBv() ? '<div class="ek-site-sum"><span>' + esc(T('bvEarned')) + '</span><b>' + t.pv.toLocaleString() + ' BV</b></div>' : '') +
      '<div class="ek-site-sum ek-site-sum--note"><span>' + esc(T('delivery')) + '</span><span>' +
        (sg?esc(sgDelivery):!t.complete ? '—' : freeGap === 0 ? esc(T('freeUnlocked')) : esc(T('addMoreFree', { gap: money(freeGap) }))) +
      '</span></div>' +
      '<button type="button" class="ek-site-checkout">' + esc(T('proceedCo')) + '</button>' +
      (S.member ? '' : '<div class="ek-site-foot-hint">' + esc(T('guestFootHint')) + '</div>');

    $$('[data-qty]', body).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id');
        var item = S.cart.filter(function (x) { return x.id === id; })[0];
        if (!item) return;
        setQty(id, item.qty + (b.getAttribute('data-qty') === 'inc' ? 1 : -1));
      });
    });
    $$('[data-rm]', body).forEach(function (b) {
      b.addEventListener('click', function () { setQty(b.getAttribute('data-rm'), 0); });
    });
    $('.ek-site-checkout', foot).addEventListener('click', function () {
      openCheckout();
    });
  }

  // ---- modal shell ----
  function modalShell(title, inner, wide) {
    var wrap = document.createElement('div');
    wrap.className = 'ek-site-modal';
    wrap.innerHTML = '<div class="ek-site-modal__ov"></div><div class="ek-site-modal__box' + (wide ? ' ek-site-modal__box--wide' : '') + '">' +
      '<div class="ek-site-modal__head"><h3>' + esc(title) + '</h3><button class="ek-site-modal__x" aria-label="Close">' + ICON.close + '</button></div>' +
      '<div class="ek-site-modal__body">' + inner + '</div></div>';
    document.body.appendChild(wrap);
    syncScrollLock();
    $('.ek-site-modal__ov', wrap).addEventListener('click', function () { closeModal(wrap); });
    $('.ek-site-modal__x', wrap).addEventListener('click', function () { closeModal(wrap); });
    var modalBody = $('.ek-site-modal__body', wrap);
    if (modalBody) {
      modalBody.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });
      modalBody.addEventListener('touchmove', function (e) { e.stopPropagation(); }, { passive: true });
    }
    return wrap;
  }

  // ---- PDPA Bilingual Privacy Notice Modal (Section 7(3) EN & BM) ----
  function openPdpaModal() {
    var w = modalShell('Privacy Notice / Notis Privasi (PDPA 2010)',
      '<div class="ek-site-sec-title" style="margin-top:0">English Version</div>' +
      '<p style="font-size:12px;color:#475569;line-height:1.55;margin:0 0 12px">' +
        '<b>ELKEN SDN. BHD. (AJL 93727)</b> processes your personal data (name, Malaysian mobile number, email address, and delivery address) strictly for order fulfilment, Customer/Member registration, duplicate-account verification (Email OTP), and customer support in accordance with the <b>Personal Data Protection Act 2010 (PDPA)</b>. You may access or correct your data anytime via My Account.' +
      '</p>' +
      '<div class="ek-site-sec-title">Versi Bahasa Malaysia</div>' +
      '<p style="font-size:12px;color:#475569;line-height:1.55;margin:0 0 16px">' +
        '<b>ELKEN SDN. BHD. (AJL 93727)</b> memproses data peribadi anda (nama, nombor telefon bimbit Malaysia, alamat e-mel, dan alamat penghantaran) khusus untuk pemprosesan pesanan, pendaftaran Customer/Ahli, pengesahan akaun pendua (OTP E-mel), serta khidmat pelanggan selaras dengan <b>Akta Perlindungan Data Peribadi 2010 (PDPA)</b>. Anda boleh mengakses atau mengemas kini data anda pada bila-bila masa melalui Pusat Akaun.' +
      '</p>' +
      '<button type="button" class="ek-site-modal__primary" id="ekPdpaClose">' + esc(T('done')) + '</button>',
      true);
    $('#ekPdpaClose', w).addEventListener('click', function () { closeModal(w); });
  }

  function bindPdpaLinks(container) {
    $$('[data-pdpa-open]', container).forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        openPdpaModal();
      });
    });
  }

  // A typed name must resolve uniquely; a Customer account is not a sponsor-directory entry.
  function memberSponsorMatch(raw){
    var q=String(raw||'').trim().toLowerCase();if(!q)return null;
    var items=DEMO_SPONSORS.map(function(s){return {id:s.id,name:s.city+' · '+s.id};});
    registry().forEach(function(a){if(a.memberType==='distributor'&&a.memberId&&!items.some(function(x){return x.id===a.memberId;}))items.push({id:a.memberId,name:a.name||a.memberId});});
    var idMatch=items.find(function(x){return x.id.toLowerCase()===q;});if(idMatch)return idMatch;
    var names=items.filter(function(x){return x.name.toLowerCase()===q;});return names.length===1?names[0]:null;
  }
  function memberSponsorCopy(k){return {label:['Sponsor','Penaja (Sponsor)','推荐人（Sponsor）'],ph:['Enter Sponsor ID or full name','Masukkan ID atau nama penuh penaja','输入推荐人 ID 或完整姓名'],search:['Find sponsor','Cari penaja','查找推荐人'],unknown:['I do not know my sponsor','Saya tidak tahu siapa penaja saya','我不知道我的推荐人'],note:['We will use your application address to match a sponsor when possible.','Jika boleh, penaja akan dipadankan berdasarkan alamat permohonan anda.','系统将按申请地址尝试匹配；未匹配时留待处理。'],linked:['From your referral link','Daripada pautan rujukan anda','已从推荐链接带入'],unverified:['This referral could not be verified. Enter a valid sponsor or choose the option below.','Rujukan ini tidak dapat disahkan. Masukkan penaja yang sah atau pilih pilihan di bawah.','此推荐链接未能验证，请填写有效推荐人或勾选下方选项。'],missing:['Enter a sponsor or select “I do not know my sponsor”.','Masukkan penaja atau pilih “Saya tidak tahu siapa penaja saya”.','请填写推荐人，或勾选「我不知道我的推荐人」。'],invalid:['No unique match. Check the Sponsor ID or full name.','Tiada padanan unik. Semak ID atau nama penuh penaja.','未找到唯一匹配，请核对推荐人 ID 或完整姓名。']}[k][S.lang==='cn'?2:S.lang==='bm'?1:0];}
  // ---- Member application only: Sponsor lookup / unknown sponsor ----
  function renderSponsorWidget(prefix, initialVal) {
    var val = String(initialVal || '').trim();
    var linked=val&&memberSponsorMatch(val), id=esc(prefix);
    return '<div class="ek-sponsor-wrap" data-sponsor-widget="'+id+'"><label class="ek-sponsor-label" for="'+id+'SponsorInput">'+esc(memberSponsorCopy('label'))+'</label>'+
      '<div class="ek-sponsor-group" id="'+id+'SponsorGroup"><input id="'+id+'SponsorInput" maxlength="100" autocomplete="off" aria-describedby="'+id+'SponsorStatus" value="'+esc(linked?linked.id:val)+'" placeholder="'+esc(memberSponsorCopy('ph'))+'"'+(linked?' readonly':'')+'>'+
      '<button type="button" class="ek-sponsor-btn" id="'+id+'SponsorBtn" aria-label="'+esc(memberSponsorCopy('search'))+'"'+(linked?' hidden':'')+'>'+ICON.search+'</button></div>'+
      '<label class="ek-sponsor-check"'+(linked?' hidden':'')+'><input type="checkbox" id="'+id+'SponsorUnknown"'+(linked?' disabled':'')+'><span>'+esc(memberSponsorCopy('unknown'))+'</span></label>'+
      '<div class="ek-sponsor-cs-note" id="'+id+'SponsorCsNote" hidden>'+esc(memberSponsorCopy('note'))+'</div>'+
      '<div id="'+id+'SponsorStatus" role="status" aria-live="polite">'+(linked?esc(memberSponsorCopy('linked')+' · '+linked.name):val?esc(memberSponsorCopy('unverified')):'')+'</div></div>';
  }

  function bindSponsorWidget(container, prefix) {
    var group = $('#' + prefix + 'SponsorGroup', container);
    var inp = $('#' + prefix + 'SponsorInput', container);
    var btn = $('#' + prefix + 'SponsorBtn', container);
    var chk = $('#' + prefix + 'SponsorUnknown', container);
    var csNote = $('#' + prefix + 'SponsorCsNote', container);
    var status = $('#' + prefix + 'SponsorStatus', container);
    if (!group || !inp || !btn || !chk || inp.readOnly) return;
    function clear(){status.textContent='';inp.removeAttribute('aria-invalid');}
    chk.addEventListener('change',function(){clear();inp.disabled=btn.disabled=chk.checked;group.classList.toggle('is-disabled',chk.checked);csNote.hidden=!chk.checked;});
    inp.addEventListener('input',clear);
    btn.addEventListener('click',function(){var match=memberSponsorMatch(inp.value);
      if(match){inp.value=match.id;inp.removeAttribute('aria-invalid');status.innerHTML='<div class="ek-sponsor-match">'+esc(T('sponsorMatched',{id:match.id,name:match.name}))+'</div>';}
      else{status.innerHTML='<div class="ek-sponsor-miss">'+esc(memberSponsorCopy(inp.value.trim()?'invalid':'missing'))+'</div>';inp.setAttribute('aria-invalid','true');inp.focus();}
    });
    inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();btn.click();}});
  }

  function readMemberSponsor(container,ref){
    var linked=ref&&memberSponsorMatch(ref);if(linked)return {id:linked.id,source:'referral'};
    if($('#ekMemberSponsorUnknown',container).checked)return {unknown:true};
    var raw=$('#ekMemberSponsorInput',container).value.trim(),match=memberSponsorMatch(raw);
    return match?{id:match.id,source:'manual'}:{error:memberSponsorCopy(raw?'invalid':'missing')};
  }

  // ---- login modal ----
  document.addEventListener('elken:library-login', function (event) {
    if (!document.getElementById('ekLibrary') || !event.detail || typeof event.detail.resume !== 'function') return;
    if (load('ek_site_member', null)?.id) event.detail.resume();
    else openLogin(false, event.detail.resume);
  });
  function openLogin(fromCheckout, afterLogin) {
    // A locked resource resumes in place. Guest checkout is not an alternative to signing in.
    var libraryAccess = isLibrary() && typeof afterLogin === 'function';
    var cur = $('.ek-site-modal');
    if (cur) closeModal(cur);
    var opener=document.activeElement;
    var w = modalShell(T('signInTitle'),
      '<p class="ek-site-modal__lead">' + esc(libraryAccess ? regCopy('Sign in to continue with this video.','Log masuk untuk meneruskan video ini.','登录后将继续查看刚才选择的视频。') : T('signInLead')) + '</p>' +
      '<label>' + esc(T('idEmailPhone')) + '<input id="ekSiteLoginId" autocomplete="username" placeholder="' + esc(T('idPh')) + '"></label>' +
      '<label>' + esc(T('password')) + '<input id="ekSiteLoginPw" type="password" autocomplete="current-password" placeholder="' + esc(T('pwPh')) + '"></label>' +
      '<button class="ek-site-modal__primary" id="ekSiteLoginGo">' + esc(T('signInBtn')) + '</button>' +
      (isShopSide() && !libraryAccess ? '<button type="button" class="ek-site-guest-purchase" id="ekGuestPurchase" aria-describedby="ekGuestPurchaseHint">' + esc(T('guestCo')) + '</button>' +
      '<p class="ek-site-modal__hint" id="ekGuestPurchaseHint">' + esc(T('guestChoiceHint')) + '</p>' : '') +
      '<div class="ek-site-modal__alt">' + esc(T('newVisitor')) + ' <a href="' + esc(registrationHref(fromCheckout)) + '" id="ekSiteToReg">' + esc(T('regAccount')) + '</a></div>' +
      '<p class="ek-site-modal__hint">' + esc(T('demoHint')) + '</p>');
    var box=$('.ek-site-modal__box',w);box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',T('signInTitle'));
    w._loginOpener=opener;var loginId=$('#ekSiteLoginId',w);loginId.focus();
    w.addEventListener('keydown',function(e){
      if(e.key==='Enter' && e.target.matches('#ekSiteLoginId,#ekSiteLoginPw')){e.preventDefault();$('#ekSiteLoginGo',w).click();}
      if(e.key==='Tab'){var nodes=box.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href]'),first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
    });
    $('#ekSiteLoginGo', w).addEventListener('click', async function () {
      var raw = ($('#ekSiteLoginId', w).value || '').trim();
      var key = raw.toLowerCase();
      var phoneKey = normPhone(raw);
      var pw = $('#ekSiteLoginPw', w).value || '';
      if (!key) { toast(T('errEnterId')); return; }
      if (!pw) { toast(T('errEnterPw')); return; }
      var candidates=registry();
      var acc=candidates.find(function(a){return String(a.memberId).toLowerCase()===key || (a.legacyCustomerId||'').toLowerCase()===key;}) ||
        candidates.find(function(a){return (a.email||'').toLowerCase()===key || (phoneKey && normPhone(a.phone)===phoneKey);});
      if (!acc) { toast(T('errNotFound')); return; }
      try {if (!(await matchesLocalPassword(acc,pw))) {toast(T('errWrongPw'));return;}} catch(e){toast(T('rw_failed'));return;}
      if (!w.isConnected) return;
      signIn(acc); closeModal(w);
      if(!isShopSide() && !fromCheckout && typeof afterLogin!=='function'){
        var home=new URL(wpHomeHref()),canonical=function(p){return p.replace(/\/index\.html$/i,'/').replace(/\/$/,'');};
        if(home.origin===location.origin && canonical(home.pathname)===canonical(location.pathname))toast(loginSuccessText());
        else goAfterSignIn(home.href,acc.memberId);
        return;
      }
      if(!$('#ekRegisterRoot'))toast(isShopSide()?T('welcomeBack',{name:acc.name}):loginSuccessText());
      if (fromCheckout) returnToCart();
      else if (typeof afterLogin === 'function') afterLogin();
    });
    var guestPurchase=$('#ekGuestPurchase',w);
    if(guestPurchase)guestPurchase.addEventListener('click', function () {
      // Guest shopping never signs in or invokes a protected action's callback.
      closeModal(w);
      if (!S.cart.length) { closeDrawer(); openCatalog(); return; }
      if (!cartTotals().complete) { openDrawer(); toast(T('priceOnReq')); return; }
      openCheckout('guest');
    });
    // Registration uses a normal local link; guest purchase and login remain separate actions.
  }

  // Registration is a full page. Only the registration shop can activate membership.
  function registrationHref(fromCart) {
    var params=new URLSearchParams(), ref=checkoutReferral();
    if(fromCart) params.set('from',isShopSide()?'store-cart':'cart');
    else if(isLibrary()) {params.set('from','library'); if(location.hash.indexOf('#category/')===0) params.set('category',location.hash.slice(10));}
    else if(isShopSide())params.set('from','store');
    if(ref) params.set('ref',ref);
    return market.href(asset('enrolment/member.html')+(params.size?'?'+params:''));
  }
  function regText(key){return ({duplicate:['This phone or email is already registered. Please sign in.','Telefon atau e-mel ini sudah didaftarkan. Sila log masuk.','该手机或邮箱已注册，请登录原账号。'],taken:['You are already signed in.','Anda telah log masuk.','你已登录。'],go:['Go to my account','Ke akaun saya','进入个人中心'],resume:['Continue registration shopping','Teruskan pembelian pendaftaran','继续选择注册商品'],shop:['Choose registration products →','Pilih produk pendaftaran →','选择注册商品 →'],next:['Next: contact details →','Seterusnya: maklumat hubungan →','下一步：联系方式 →'],back:['← Personal details','← Maklumat peribadi','← 返回个人资料']})[key][S.lang==='cn'?2:S.lang==='bm'?1:0];}
  function registrationError(root, el, msg){var note=$('[data-reg-error]',root);if(note)note.textContent=msg; if(el){el.setAttribute('aria-invalid','true');el.focus();}if(!note)toast(msg);}
  async function deriveLocalPassword(value,salt){var c=window.crypto, key=await c.subtle.importKey('raw',new TextEncoder().encode(value),'PBKDF2',false,['deriveBits']);var bytes=await c.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:Uint8Array.from(salt)},key,256);return Array.from(new Uint8Array(bytes)).join(',');}
  async function storeLocalPassword(acc,value){var salt=Array.from(window.crypto.getRandomValues(new Uint8Array(16)));acc.passwordCheck={salt:salt,value:await deriveLocalPassword(value,salt)};delete acc.password;}
  async function matchesLocalPassword(acc,value){return acc.passwordCheck ? (await deriveLocalPassword(value,acc.passwordCheck.salt))===acc.passwordCheck.value : acc.password===value;}
  var REG_FLASH='ek_reg_login_flash';
  function regCopy(en,bm,cn){return S.lang==='cn'?cn:S.lang==='bm'?bm:en;}
  function loginSuccessText(){return regCopy('Signed in successfully.','Anda berjaya log masuk.','登录成功。');}
  function goAfterSignIn(url,id){
    try{sessionStorage.setItem(REG_FLASH,JSON.stringify({id:id,until:Date.now()+60000}));}catch(e){}
    replacePage(url);
  }
  function showRegistrationFlash(){try{var f=JSON.parse(sessionStorage.getItem(REG_FLASH));if(!f)return;sessionStorage.removeItem(REG_FLASH);if(S.member&&f.id===S.member.id&&Date.now()<f.until)toast(loginSuccessText());}catch(e){}}
  function renderStoreDetail(){
    var root=$('#ekProductRoot');if(!root)return;
    var item=prod(new URLSearchParams(location.search).get('sku')),i=S.lang==='cn'?2:S.lang==='bm'?1:0;
    var text=function(en,bm,cn){return [en,bm,cn][i];},back=text('Back to shop','Kembali ke kedai','返回商城');
    document.documentElement.lang=['en','ms','zh-Hans'][i];
    var crumb='<a class="detail-back" href="'+esc(shopHomeHref())+'">← '+esc(back)+'</a>';
    if(!item){document.title=text('Product unavailable','Produk tidak tersedia','商品暂未上架')+' · Elken Shop';root.innerHTML=crumb+'<h1>'+esc(document.title.split(' · ')[0])+'</h1>';return;}
    var pid=item.parent||item.id,base=prod(pid),opts=Array.from(storeItems.values()).filter(function(p){return p.parent===pid;});
    var optId=item.parent?item.id:null;
    var title=item.optionLabel||item.name;document.title=title+' · Elken Shop';
    var optsHtml=opts.length?'<label class="detail-option">'+esc(text('Choose a product','Pilih produk','选择款式'))+'<select id="ekProductOption">'+(optId?'':'<option value="">'+esc(text('Select an option','Pilih satu pilihan','请选择款式'))+'</option>')+opts.map(function(p){return '<option value="'+esc(p.id)+'"'+(p.id===optId?' selected':'')+'>'+esc(p.optionLabel)+'</option>';}).join('')+'</select></label>':'';
    root.innerHTML=crumb+'<div class="detail-card"><div class="detail-art">'+(item.image?'<img src="'+esc(asset(item.image))+'" alt="'+esc(base.name)+'">':'')+'</div><section><p class="detail-kicker">ELKEN SHOP · '+esc(base.category)+'</p>'+(item.parent?'<p class="detail-family">'+esc(base.name)+'</p>':'')+'<h1>'+esc(title)+'</h1><p class="detail-desc">'+esc(base.desc||'')+'</p>'+optsHtml+'<div class="detail-price"><strong>'+esc(money(cartUnitPrice(item,S.member)))+'</strong><span>'+esc(T(canSeeBv()?'cartMember':'cartRetail'))+'</span></div><button type="button" id="ekProductAdd"'+(opts.length&&!optId?' disabled':'')+'>'+esc(storeText('add'))+'</button></section></div>';
    if(canSeeBv()&&Number.isFinite(item.pv)){var bv=document.createElement('span');bv.textContent='BV '+item.pv.toFixed(2);$('.detail-price',root).appendChild(bv);}
    var choose=$('#ekProductOption',root);if(choose)choose.onchange=function(){if(this.value)goTo(productHref(this.value));};
    $('#ekProductAdd',root).onclick=function(){addToCart(item.id,1);};
  }
  function updateMemberUI() {
    // The library is the shop's public area, even when a signed-in member visits.
    // This badge never changes the account, cart or pricing tier.
    var surface=!isShopSide()?'wp':!isLibrary()&&memberShopEligible(S.member)?'member':'retail';
    if(document.documentElement.dataset.ekStoreSurface!==surface){
      document.documentElement.dataset.ekStoreSurface=surface;
      document.dispatchEvent(new Event('elken:surface-changed'));
    }
    renderStoreDetail();
    if(catalog){updateStoreCopy();renderCatalog();}
    $$('.ek-site-buynow-pv').forEach(function (b) {
      b.style.display = canSeeBv() ? '' : 'none';
    });
    $$('.ek-site-member').forEach(function (chip) {
      if(chip._refreshAccount)chip._refreshAccount();
    });
  }

  // ---- shipping address add / edit modal ----
  function addressLines(prefix,a){
    var hints=['No. 11, Jalan TP 5','Taman / Apartment / Building','',''];
    return [1,2,3,4].map(function(n){
      var label=n===1?T('addrLine1'):T('addrLine2').replace('2',String(n));
      var value=a['addrLine'+n]||(n===1&&prefix==='ekCoAddr'?a.address:'');
      return '<label>'+esc(label)+'<input id="'+prefix+n+'" value="'+esc(value||'')+'" placeholder="'+hints[n-1]+'"></label>';
    }).join('');
  }
  // Old address records may contain towns that are not in the postal directory.
  // Preserve those only for the saved state, never carry them across state changes.
  function cityPicker(state,city,initial){
    var directory=window.ElkenPostalCities||{},saved={state:state.value,city:initial};
    function update(value){
      var cities=Array.isArray(directory[state.value])?directory[state.value].slice():[];
      if(state.value==='Singapore')cities=['Singapore'];
      if(value&&!cities.includes(value))cities.unshift(value);
      city.replaceChildren(new Option(regCopy('Select city','Pilih bandar','请选择城市'),''));
      cities.forEach(function(name){city.add(new Option(name,name));});
      city.disabled=!state.value&&!value;
      city.value=value||(cities.length===1?cities[0]:'');
    }
    state.addEventListener('change',function(){update(state.value===saved.state?saved.city:'');});
    update(initial);
    return function(value){saved={state:state.value,city:value};update(value);};
  }
  function openAddressModal(slot) {
    if (!S.member||!ADDR_SLOTS.includes(slot)) return;
    var owner=S.member.id,acc=currentAddressAccount(),existingAddr=addressBook(acc)[slot],isShipping=shippingSlot(slot);
    if(existingAddr&&!isShipping)return;
    var cur = $('.ek-site-modal');if(cur)closeModal(cur);
    // The registered home address is a suggestion until Permanent is explicitly saved.
    var seed=existingAddr||(slot==='Permanent'?acc:{});
    existingAddr=Object.assign({recipName:acc.name||'',recipPhone:acc.phone||''},seed);
    var country=String(existingAddr.country||(isShipping?(sg?'SINGAPORE':'MALAYSIA'):acc.country)||'MALAYSIA').toUpperCase(),isMY=country==='MALAYSIA',isSG=country==='SINGAPORE';
    var curState = existingAddr.state||(isSG?'Singapore':'');
    var states=isSG?['Singapore']:MY_STATES.map(function(st){return st.name;});
    if(curState&&!states.includes(curState))states.unshift(curState);
    var stateOpts = states.map(function (name) {
      return '<option value="'+esc(name)+'"'+(name===curState?' selected':'')+'>'+esc(name)+'</option>';
    }).join('');
    var w = modalShell(slot,
      '<p class="ek-site-co__hint">'+esc(isShipping?regCopy('Available at checkout after saving.','Boleh dipilih semasa pembayaran selepas disimpan.','保存后可在下单时选择。'):regCopy('Check this address before saving. Once saved, it cannot be edited.','Semak alamat sebelum menyimpan. Alamat tidak boleh diubah selepas disimpan.','请核对地址。首次保存后不可修改。'))+'</p>' +
      '<div class="ek-site-reg-grid">' +
        '<label>' + esc(T('recipName')) + ' *<input id="ekAddrRecip" value="' + esc(existingAddr ? (existingAddr.recipName || '') : (S.member.name || '')) + '" placeholder="' + esc(T('recipName')) + '"></label>' +
        renderPhoneField('ekAddrPhone', T('recipPhone') + ' *', existingAddr ? (existingAddr.recipPhone || '') : (S.member.phone || '')) +
      '</div>' +
      addressLines('ekAddr',existingAddr) +
      '<div class="ek-site-reg-grid">' +
        (isMY||isSG?'<label>'+esc(T('stateLabel'))+'<select id="ekAddrState"><option value="">'+esc(regCopy('Select state','Pilih negeri','请选择州属'))+'</option>'+stateOpts+'</select></label>':'<label>'+esc(regCopy('State / region (optional)','Negeri / wilayah (pilihan)','州 / 地区（选填）'))+'<input id="ekAddrState" value="'+esc(curState)+'"></label>') +
        '<label>'+esc(T('city'))+(isMY||isSG?'<select id="ekAddrCity"></select>':'<input id="ekAddrCity" value="'+esc(existingAddr.city||'')+'">')+'</label>' +
      '</div>' +
      '<label>'+esc(T('postcode'))+'<input id="ekAddrPostcode" maxlength="'+(isMY?5:isSG?6:16)+'" inputmode="'+(isMY||isSG?'numeric':'text')+'" value="'+esc(existingAddr.postcode||'')+'"></label>' +
      '<p class="ek-site-co__hint">'+esc(T('countryReg'))+': '+esc(country)+'</p>' +
      '<button type="button" class="ek-site-modal__primary" id="ekAddrSaveBtn">' + esc(T('saveChanges')) + '</button>',
      true);

    if(isMY||isSG)cityPicker($('#ekAddrState',w),$('#ekAddrCity',w),existingAddr.city||'');
    $('#ekAddrSaveBtn', w).addEventListener('click', function () {
      if(!w.isConnected||!S.member||S.member.id!==owner||(load('ek_site_member',null)||{}).id!==owner){closeModal(w);return;}
      var recipName = ($('#ekAddrRecip', w).value || '').trim();
      var phoneChk = readPhoneField(w, 'ekAddrPhone');
      var addr1 = ($('#ekAddr1', w).value || '').trim();
      var addr2 = $('#ekAddr2',w).value.trim();
      var addr3 = $('#ekAddr3',w).value.trim();
      var addr4 = $('#ekAddr4',w).value.trim();
      var postcode = ($('#ekAddrPostcode', w).value || '').trim();
      var city = ($('#ekAddrCity', w).value || '').trim();
      var state = $('#ekAddrState', w).value;
      if(isMY&&!state){toast(regCopy('Select a state.','Pilih negeri.','请选择州属。'));return;}

      if (!recipName) { toast(T('errName')); return; }
      if (!phoneChk.valid) { toast(T('errPhone')); return; }
      if (!addr1) { toast(T('errAddrLine1')); return; }
      if (/p\.?\s*o\.?\s*box/i.test([addr1,addr2,addr3,addr4].join(' '))) { toast(T('errPoBox')); return; }
      if (isMY&&!/^\d{5}$/.test(postcode)) { toast(T('errPostcode')); return; }
      if (!city) { toast(T('errCity')); return; }
      var list=registry(),record=list.find(function(a){return a.memberId===owner;});
      if(!record){toast(T('rw_failed'));return;}
      var latest=addressBook(record);
      if(!isShipping&&latest[slot]){closeModal(w);renderAccountPage();toast(regCopy('Address already saved.','Alamat telah disimpan.','地址已保存，不可修改。'));return;}
      if(isSG&&!/^\d{6}$/.test(postcode)){toast(regCopy('Enter a 6-digit postcode.','Masukkan poskod 6 digit.','请输入 6 位邮编。'));return;}
      record.addressBook=Object.assign({},latest);record.addressBook[slot]={id:slot,label:slot,recipName:recipName,recipPhone:phoneChk.phone,addrLine1:addr1,addrLine2:addr2,addrLine3:addr3,addrLine4:addr4,postcode:postcode,city:city,state:state,country:country};
      try{localStorage.setItem(REG_KEY,JSON.stringify(list));}catch(e){toast(T('rw_failed'));return;}
      S.member.addressBook=record.addressBook;saveMemberProfile();
      closeModal(w);renderAccountPage();toast(T('addrSaved'));
    });
  }

  // ---- Standalone checkout. Keep contact details and the payment draft out of URLs/storage. ----
  var checkoutDetails = null;
  function checkoutCartHref(){return (new URLSearchParams(location.search).get('from')==='store'?storeHref():asset('index.html'))+'#cart';}
  function returnToCart() {
    if (!$('#ekCheckoutRoot')) { openDrawer(); return; }
    goTo(checkoutCartHref());
  }
  function checkoutPanel(title, content, split) {
    var root = $('#ekCheckoutRoot');
    root.innerHTML = '<h1 tabindex="-1" class="co-title">' + esc(title) + '</h1>' +
      (split ? '<div class="co-layout"><section class="co-panel ek-site-modal__body">' : '<section class="co-panel co-single ek-site-modal__body">') + content + (split ? '</aside></div>' : '</section>');
    document.title = title + ' · Elken';
    $('.co-title', root).focus();
    return root;
  }
  function bootCheckout() {
    var root = $('#ekCheckoutRoot');
    if (!root) return;
    document.documentElement.lang = S.lang === 'cn' ? 'zh-Hans' : S.lang === 'bm' ? 'ms' : 'en';
    $('#ekCheckoutBackText').textContent = T('cart');
    $('#ekCheckoutBack').addEventListener('click', returnToCart);
    if (sg) { checkoutPanel('Singapore · '+T('coTitleMember'),'<p>'+esc(regCopy('Checkout is unavailable in the Singapore demo. Your Singapore cart is saved; no payment was taken.','Pembayaran belum tersedia dalam demo Singapura. Troli anda disimpan.','新加坡演示暂不开放结账；购物车已保留，不会扣款。'))+'</p><a href="'+esc(checkoutCartHref())+'">'+esc(T('cart'))+'</a>');return; }
    var guest = new URLSearchParams(location.search).get('mode') === 'guest';
    if (!S.cart.length || !cartTotals().complete || (!S.member && !guest)) {
      var msg = !S.cart.length ? T('cartEmpty') : !cartTotals().complete ? T('priceOnReq') : T('guestFootHint');
      checkoutPanel(T('coTitleMember'), '<p>' + esc(msg) + '</p><a href="' + checkoutCartHref() + '">' + esc(T('cart')) + '</a>');
      return;
    }
    renderCheckoutPage();
  }
  // Use the catalogue's merchandise BV (including quantity), not the retail total or referral credit.
  var GUEST_MEMBER_MIN_BV = 30;
  function openMemberOffer() {
    if ($('.ek-join-offer')) return;
    if (!drawer || !drawer.classList.contains('is-open')) openDrawer();
    var trigger = $('.ek-site-checkout', drawer);
    var txt = function(en,bm,cn){return esc(regCopy(en,bm,cn));};
    var title = regCopy('Your order qualifies for membership','Pesanan anda layak untuk pendaftaran ahli','您的订单已满足会员注册条件');
    var body = '<div class="ek-join-banner"><span>'+txt('Member registration','Pendaftaran ahli','会员注册')+'</span>' +
      '<svg aria-hidden="true" viewBox="0 0 82 52" fill="none" stroke="currentColor" stroke-width="2.1"><g transform="rotate(-13 42 26)"><rect x="15" y="7" width="53" height="34" rx="5"/><path d="M15 17h53M25 31h15"/></g><circle cx="20" cy="38" r="10" fill="#edf5ff"/><path d="m15 38 3.5 3.5 6.5-7"/></svg></div>' +
      '<h2 id="ekJoinTitle">'+esc(title)+'</h2><p id="ekJoinLead">'+txt('Check out now, or register as a Member to enjoy more benefits.','Teruskan pembayaran atau daftar sebagai ahli untuk menikmati lebih banyak manfaat.','您可以直接结算，也可以先注册成为会员，享受更多权益。')+'</p>' +
      '<details class="ek-join-perks"><summary>'+txt('View member benefits','Lihat manfaat ahli','查看会员权益')+'</summary><ul><li>'+txt('Shop at member prices on eligible products.','Beli produk yang layak pada harga ahli.','购买适用商品时享受会员价。')+'</li><li>'+txt('Access the Member eShop and its member-only selection.','Akses kedai ahli dan pilihan produk eksklusif ahli.','进入会员商城，选购会员专属商品。')+'</li></ul></details>' +
      '<div class="ek-join-actions"><button type="button" class="ek-join-checkout">'+txt('Continue to checkout','Teruskan pembayaran','直接结算')+'</button><a class="ek-join-register" href="'+esc(registrationHref(true))+'">'+txt('Register as a Member','Daftar sebagai ahli','注册成为会员')+'</a></div>';
    var w = modalShell('', body); w.classList.add('ek-join-offer');
    var box = $('.ek-site-modal__box',w), x = $('.ek-site-modal__x',w), direct = $('.ek-join-checkout',w), join = $('.ek-join-register',w);
    box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-labelledby','ekJoinTitle'); box.setAttribute('aria-describedby','ekJoinLead');
    x.setAttribute('aria-label',regCopy('Back to cart','Kembali ke troli','返回购物车'));
    w._loginOpener = trigger; drawer.inert = true;
    w._onDismiss = function(){drawer.inert = !drawer.classList.contains('is-open');};
    direct.addEventListener('click',function(){closeModal(w); proceedToCheckout();});
    join.addEventListener('click',function(){closeModal(w);}); // normal same-tab link; keep the retail cart untouched
    w.addEventListener('keydown',function(e){if(e.key !== 'Tab')return;
      if(e.shiftKey && document.activeElement===x){e.preventDefault();join.focus();}
      else if(!e.shiftKey && document.activeElement===join){e.preventDefault();x.focus();}
    });
    direct.focus();
  }
  function openCheckout(mode) {
    if (!S.cart.length) { toast(T('cartEmpty')); return; }
    var totals = cartTotals();
    if (!totals.complete) { toast(T('priceOnReq')); return; }
    if (!S.member && !sg && totals.pv >= GUEST_MEMBER_MIN_BV) { openMemberOffer(); return; }
    if (!S.member && sg && mode !== 'guest') { openLogin(true); return; }
    proceedToCheckout();
  }
  function proceedToCheckout() {
    var url = new URL(asset('checkout/index.html'), location.href);
    if (isShopSide()) url.searchParams.set('from','store');
    if (!S.member) url.searchParams.set('mode','guest');
    var ref = checkoutReferral();
    if (ref) url.searchParams.set('ref',ref);
    if ($('#ekCheckoutRoot') && url.href === location.href) { closeModal($('.ek-site-modal')); return; }
    goTo(url.href);
  }
  function renderCheckoutPage() {
    var t = cartTotals();
    var isGuest = !S.member;
    var isDist = S.member && S.member.memberType === 'distributor';
    var book=!isGuest?addressBook(currentAddressAccount()):{};
    var savedAddrs=ADDR_SLOTS.filter(function(slot){return book[slot]&&String(book[slot].addrLine1||'').trim();}).map(function(slot){return Object.assign({},book[slot],{id:slot,label:slot});});
    var defAddr=savedAddrs.find(function(a){return shippingSlot(a.id);})||savedAddrs[0]||null;
    var stockistOpts = STOCKISTS.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>';
    }).join('');
    var curState = (defAddr && defAddr.state) ? defAddr.state : ((S.member && S.member.state) ? S.member.state : 'W.P. Kuala Lumpur');
    var stateOpts = MY_STATES.map(function (st) {
      return '<option value="' + esc(st.name) + '"' + (st.name === curState ? ' selected' : '') + '>' + esc(st.name) + '</option>';
    }).join('');
    var countries = Array.from(new Set(['MALAYSIA'].concat(savedAddrs.map(function(a){return String(a.country || 'MALAYSIA').toUpperCase();}))));
    var countryHtml = countries.length > 1 ? '<label>'+esc(T('countryReg'))+'<select id="ekCoCountry">'+countries.map(function(c){return '<option>'+esc(c)+'</option>';}).join('')+'</select></label>' : '';
    var savedAddrHtml = (!isGuest && savedAddrs.length)
      ? '<label>' + esc(T('savedAddrSelect')) + '<select id="ekCoSavedAddr">' +
          savedAddrs.map(function (a) {
            var tag = a.label + ' — ';
            var summary = tag + (a.recipName || '') + ', ' + (a.addrLine1 || '') + (a.postcode ? (', ' + a.postcode + ' ' + a.city) : '');
            return '<option value="' + esc(a.id) + '"' + (defAddr && defAddr.id === a.id ? ' selected' : '') + '>' + esc(summary) + '</option>';
          }).join('') +
          '<option value="__new__">' + esc(T('newAddrOpt')) + '</option>' +
        '</select></label><button type="button" class="ek-site-btn-sm ek-site-btn-sm--ghost" id="ekCoEditCopy">'+esc(regCopy('Edit for this order','Edit untuk pesanan ini','仅修改本次订单地址'))+'</button><p id="ekCoAddressMode" class="ek-site-co__hint" aria-live="polite"></p>'
      : '';

    var headerBanner = isGuest
      ? '<div class="ek-site-banner"><span>' + T('coBannerGuest') + '</span><a href="#" id="ekCoSignIn">' + esc(T('haveIdSignIn')) + '</a></div>'
      : '<div class="ek-site-banner"><span>' + esc(T('orderingAs')) + ' <b>' + esc(S.member.name) + '</b> (' + esc(S.member.id) + ') ' +
        (isDist ? '<span class="ek-site-badge ek-site-badge--distributor">Distributor</span>' : '<span class="ek-site-badge ek-site-badge--consumer">Customer</span>') +
        '</span>' + (isDist ? '<span>Sponsor: ' + esc(S.member.sponsor || 'Company Pool') + '</span>' : '') + '</div>';

    var guestAccountHtml = isGuest
      ? '<div class="ek-site-sec-title">' + esc(T('secOwner')) + '</div>' +
        '<div class="ek-site-reg-grid">' +
          '<label>' + esc(T('fullName')) + '<input id="ekCoName" placeholder="e.g. Tan Wei Ming"></label>' +
          renderPhoneField('ekCoPhone', T('mobilePhone'), '') +
        '</div>' +
        '<div class="ek-site-reg-grid">' +
          '<label>' + esc(T('emailAddr')) + '<input id="ekCoEmail" type="email" placeholder="you@email.com"></label>' +
          '<label>' + esc(T('password')) + ' <span class="ek-site-optional">(' + esc(T('pwMin')) + ')</span><input id="ekCoPw" type="password" placeholder="' + esc(T('pwMin')) + '"></label>' +
        '</div>' +
        '<div class="ek-site-dup-hint"><span>' + T('dupHintText') + '</span><button type="button" class="ek-site-demo-fill" id="ekCoTestOtpBtn">' + esc(T('testOtpBtn')) + '</button></div>' +
        '<div id="ekCoOtpSlot"></div>'
      : '';

    var sameAsOwnerCheck = isGuest
      ? '<label class="ek-site-check"><input type="checkbox" id="ekCoSameRecip" checked> ' + esc(T('sameAsOwner')) + '</label>'
      : '';

    var availCoupons = [];
    if (!isGuest) {
      var rAcc = registry().filter(function (a) { return a.memberId === S.member.id; })[0];
      availCoupons = (rAcc ? ensureMemberCoupons(rAcc) : ensureMemberCoupons(S.member)).filter(function (c) {
        return c.status === 'available' && !isCouponExpired(c);
      });
    }
    var couponSelHtml = (!isGuest && availCoupons.length)
      ? '<label style="margin-top:8px">' + esc(T('couponSelect')) + '<select id="ekCoCoupon">' +
          '<option value="">' + esc(T('couponNone')) + '</option>' +
          availCoupons.map(function (c) {
            var disc = calcCouponDiscount(c, t.total);
            var ok = t.total >= (c.minSpend || 0);
            var lbl = c.code + ' — ' + prpName(c) + (ok ? (' (-' + money(disc) + ')') : (' (' + T('couponMinSpend', { min: money(c.minSpend) }) + ')'));
            return '<option value="' + esc(c.id) + '"' + (ok ? '' : ' disabled') + '>' + esc(lbl) + '</option>';
          }).join('') +
        '</select></label>'
      : '';

    var w = checkoutPanel(isGuest ? T('coTitleGuest') : T('coTitleMember'),
      headerBanner +
      guestAccountHtml +
      '<div class="ek-site-sec-title">' + esc(isGuest ? T('secDeliveryGuest') : T('secDeliveryMember')) + '</div>' +
      '<label>' + esc(T('deliveryMethod')) + '<select id="ekCoDelivery"><option value="home_delivery">' + esc(T('homeDelivery')) + '</option><option value="stockist_pickup">' + esc(T('stockistPickup')) + '</option></select></label>' +
      (savedAddrHtml ? '<div id="ekCoAddressSource">'+savedAddrHtml+'</div>' : '') +
      sameAsOwnerCheck +
      '<div id="ekCoRecipFields" style="' + (isGuest ? 'display:none' : '') + '">' +
        '<div class="ek-site-reg-grid">' +
          '<label>' + esc(T('recipName')) + '<input id="ekCoRecipName" value="' + esc(defAddr ? (defAddr.recipName || S.member.name) : (S.member ? S.member.name : '')) + '" placeholder="' + esc(T('recipName')) + '"></label>' +
          renderPhoneField('ekCoRecipPhone', T('recipPhone'), (defAddr && defAddr.recipPhone) || (S.member && S.member.phone) || '') +
        '</div>' +
      '</div>' +
      '<div id="ekCoStockistWrap" style="display:none">' +
        '<label>' + esc(T('selectStockist')) + '<select id="ekCoStockist">' + stockistOpts + '</select></label>' +
        '<div id="ekCoStockistInfo" class="ek-site-stockist-info"></div>' +
      '</div>' +
      '<div id="ekCoAddrWrap">' +
        countryHtml +
        addressLines('ekCoAddr',defAddr||S.member||{}) +
        '<div class="ek-site-reg-grid">' +
          '<label>'+esc(T('stateLabel'))+'<select id="ekCoState">'+stateOpts+'</select></label>' +
          '<label>'+esc(T('city'))+'<select id="ekCoCity"></select></label>' +
        '</div>' +
        '<label>'+esc(T('postcode'))+'<input id="ekCoPostcode" maxlength="5" inputmode="numeric" value="'+esc((defAddr||S.member||{}).postcode||'')+'" placeholder="e.g. 47600"></label>' +
        (isGuest ? '' : '<div id="ekCoZonePill" class="ek-site-region-pill"></div>') +
      '</div>' +
      '</section><aside class="co-panel ek-site-modal__body" aria-label="' + esc(T('secSummary')) + '"><div class="ek-site-sec-title">' + esc(T('secSummary')) + '</div>' +
      couponSelHtml +
      '<div class="ek-site-co__row"><span>' + esc(canSeeBv() ? T('itemsBv', { n: cartCount() }) : T('itemsBv', { n: cartCount() }).replace(/\s*·\s*BV/i, '')) + '</span><b>' + money(t.total) + (canSeeBv() ? (' · ' + t.pv.toLocaleString() + ' BV') : '') + '</b></div>' +
      '<div class="ek-site-co__row" id="ekCoCouponRow" style="display:none"><span>' + esc(T('couponDiscount')) + '</span><b id="ekCoDiscount" style="color:#047857">-RM 0.00</b></div>' +
      '<div class="ek-site-co__row"><span>' + esc(T('shipFee')) + '</span><b id="ekCoShipFee">RM 0.00</b></div>' +
      '<div class="ek-site-co__row"><span>' + esc(T('totalPayable')) + '</span><b id="ekCoGrand">' + money(t.total) + '</b></div>' +
      '<div class="ek-site-sst-note">' + esc(T('sstNote')) + '</div>' +
      '<div class="ek-site-legal-box">' +
        '<label class="ek-site-check"><input type="checkbox" id="ekCoPdpaCheck"><span>' + T('pdpaAgree') + '</span></label>' +
      '</div>' +
      '<button class="ek-site-modal__primary" id="ekCoSubmit" style="margin-top:6px">' + esc(isGuest ? T('btnPayGuest') : T('btnPayMember')) + '</button>',
      true);

    bindPdpaLinks(w);

    function refreshStockistInfo() {
      var sid = $('#ekCoStockist', w).value;
      var stk = STOCKISTS.filter(function (s) { return s.id === sid; })[0] || STOCKISTS[0];
      if (stk && $('#ekCoStockistInfo', w)) {
        $('#ekCoStockistInfo', w).innerHTML = '<b>' + esc(stk.name) + '</b><br>' + esc(stk.addr) + '<br>' + esc(stk.hours);
      }
    }

    function getSelectedCoupon() {
      var selEl = $('#ekCoCoupon', w);
      var cid = selEl ? selEl.value : '';
      if (!cid) return null;
      return availCoupons.filter(function (c) { return c.id === cid; })[0] || null;
    }

    function unsupportedDestination() {
      return countryField && (countryField.value !== 'MALAYSIA' || !MY_STATES.some(function(s){return s.name===stateField.value;}));
    }
    function deliveryAreaNote() {
      return regCopy('Home delivery requires a Malaysian address and state.','Penghantaran ke rumah memerlukan alamat dan negeri di Malaysia.','宅配仅支持马来西亚地址，请选择马来西亚州属。');
    }
    function refreshTotals() {
      var del = $('#ekCoDelivery', w).value;
      var stVal = $('#ekCoState', w).value;
      var pcVal = $('#ekCoPostcode', w).value;
      var reg = detectRegionFromAddr(stVal, pcVal);
      var ship = calcShipping(t.total, reg, del);
      var selC = getSelectedCoupon();
      var disc = calcCouponDiscount(selC, t.total);
      var feeTxt = ship === 0 ? 'FREE (RM 0.00)' : money(ship);
      if ($('#ekCoCouponRow', w)) {
        $('#ekCoCouponRow', w).style.display = disc > 0 ? '' : 'none';
        if ($('#ekCoDiscount', w)) $('#ekCoDiscount', w).textContent = '-' + money(disc);
      }
      var unavailable = del === 'home_delivery' && unsupportedDestination();
      $('#ekCoShipFee', w).textContent = unavailable ? '—' : feeTxt;
      $('#ekCoGrand', w).textContent = unavailable ? '—' : money(Math.max(0, t.total - disc) + ship);
      $('#ekCoStockistWrap', w).style.display = del === 'stockist_pickup' ? '' : 'none';
      $('#ekCoAddrWrap', w).style.display = del === 'stockist_pickup' ? 'none' : '';
      if ($('#ekCoZonePill', w)) {
        var zoneName = reg === 'EM' ? T('zoneEm') : T('zoneWm');
        $('#ekCoZonePill', w).textContent = unavailable ? deliveryAreaNote() : T('zoneDetected', { zone: zoneName, fee: feeTxt });
      }
      refreshStockistInfo();
    }

    $('#ekCoDelivery', w).addEventListener('change', refreshTotals);
    $('#ekCoState', w).addEventListener('change', refreshTotals);
    $('#ekCoPostcode', w).addEventListener('input', refreshTotals);
    $('#ekCoStockist', w).addEventListener('change', refreshStockistInfo);
    var couponSelect=$('#ekCoCoupon',w);
    if(couponSelect){
      couponSelect.addEventListener('change',refreshTotals);
      var choice;
      try{choice=JSON.parse(sessionStorage.getItem('ek_wallet_choice'));}catch(e){}
      if(choice&&choice.member===S.member.id&&choice.market===market.code){
        var intended=availCoupons.find(function(c){return c.id===choice.id;});
        if(intended&&calcCouponDiscount(intended,t.total)>0)couponSelect.value=intended.id;
        else if(intended)toast(T('couponMinSpend',{min:money(intended.minSpend)}));
        try{sessionStorage.removeItem('ek_wallet_choice');}catch(e){}
      }
    }
    var source = $('#ekCoSavedAddr', w), countryField = $('#ekCoCountry', w);
    var stateField = $('#ekCoState', w);
    var loadCity=cityPicker(stateField,$('#ekCoCity',w),(defAddr||S.member||{}).city||'');
    var fields = ['ekCoRecipName','ekCoRecipPhoneCode','ekCoRecipPhone','ekCoAddr1','ekCoAddr2','ekCoAddr3','ekCoAddr4','ekCoPostcode','ekCoCity','ekCoState','ekCoCountry'].map(function(id){return $('#'+id,w);}).filter(Boolean);
    var savedValues = null;
    function addressValues() { return fields.map(function(el){return el.value;}); }
    function syncAddressMode() {
      if (!source) return;
      var pickup = $('#ekCoDelivery',w).value === 'stockist_pickup';
      var locked = !pickup && source.value !== '__new__';
      $('#ekCoAddressSource',w).hidden = pickup;
      fields.forEach(function(el){
        if (el.tagName === 'SELECT') el.disabled = locked;
        else el.readOnly = locked;
      });
      $('#ekCoEditCopy',w).hidden = !locked;
      $('#ekCoAddressMode',w).textContent = locked
        ? regCopy('Saved address · Read only','Alamat tersimpan · Baca sahaja','已保存地址 · 只读')
        : regCopy('For this order only. Your address book will not change.','Untuk pesanan ini sahaja. Buku alamat anda tidak akan berubah.','仅用于本次订单，不会更改地址簿。');
    }
    function editOrderCopy() {
      if (!source || source.value === '__new__') return;
      // Switching source here must not run the blank-address initializer.
      source.value = '__new__'; savedValues = null;
      syncAddressMode();
    }
    function checkAddressChanges() {
      if (savedValues && fields.some(function(el,i){return el.value !== savedValues[i];})) editOrderCopy();
    }
    function loadAddressSelection() {
      var picked = savedAddrs.find(function(a){return a.id === source.value;}) || {};
      $('#ekCoRecipName',w).value = picked.recipName || S.member.name || '';
      fillPhoneField(w,'ekCoRecipPhone',picked.recipPhone || S.member.phone);
      $('#ekCoAddr1',w).value = picked.addrLine1 || '';
      $('#ekCoAddr2',w).value = picked.addrLine2 || '';
      $('#ekCoAddr3',w).value = picked.addrLine3 || '';
      $('#ekCoAddr4',w).value = picked.addrLine4 || '';
      $('#ekCoPostcode',w).value = picked.postcode || '';
      if (countryField) countryField.value = String(picked.country || 'MALAYSIA').toUpperCase();
      var state = picked.id ? (picked.state || '') : (MY_STATES.some(function(s){return s.name===S.member.state;}) ? S.member.state : 'W.P. Kuala Lumpur');
      stateField.innerHTML = stateOpts;
      if (!MY_STATES.some(function(s){return s.name===state;})) stateField.add(new Option(state,state));
      stateField.value = state;
      loadCity(picked.city||'');
      savedValues = picked.id ? addressValues() : null;
      syncAddressMode(); refreshTotals();
    }
    if (source) {
      source.addEventListener('change',loadAddressSelection);
      $('#ekCoEditCopy',w).addEventListener('click',function(){editOrderCopy();$('#ekCoAddr1',w).focus();});
      fields.forEach(function(el){
        if (el.tagName === 'INPUT') {
          // Copy before the browser applies the first keystroke/paste; focus and selection alone stay read-only.
          el.addEventListener('keydown',function(e){
            if (el.readOnly && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length===1 || e.key==='Backspace' || e.key==='Delete')) editOrderCopy();
          });
          el.addEventListener('paste',function(){if(el.readOnly)editOrderCopy();});
        }
        el.addEventListener('input',checkAddressChanges);
        el.addEventListener('change',checkAddressChanges);
      });
      if (countryField) countryField.addEventListener('change',refreshTotals);
      $('#ekCoDelivery',w).addEventListener('change',syncAddressMode);
      loadAddressSelection();
    } else refreshTotals();

    if ($('#ekCoSignIn', w)) {
      $('#ekCoSignIn', w).addEventListener('click', function (e) {
        e.preventDefault(); openLogin(true);
      });
    }
    if ($('#ekCoSameRecip', w)) {
      $('#ekCoSameRecip', w).addEventListener('change', function (e) {
        $('#ekCoRecipFields', w).style.display = e.target.checked ? 'none' : '';
      });
    }

    // ---- guest duplicate check & inline OTP claim ----
    var demoOtp = '123456';
    function runDupCheck() {
      if (!isGuest) return false;
      var phone = readPhoneField(w, 'ekCoPhone').phone;
      var email = ($('#ekCoEmail', w).value || '').trim();
      var dup = checkDuplicate(phone, email);
      var slot = $('#ekCoOtpSlot', w);
      if (!dup.exists) {
        slot.innerHTML = '';
        return false;
      }
      var roleLabel = dup.memberType === 'consumer' ? 'Customer' : 'Distributor';
      slot.innerHTML =
        '<div class="ek-site-otp-box">' +
          '<strong>' + esc(T('otpExistsTitle', { id: dup.maskedMemberId, role: roleLabel })) + '</strong>' +
          T('otpExistsBody', { contact: esc(dup.acc.email || dup.maskedPhone) }) +
          '<div class="ek-site-otp-row">' +
            '<button type="button" class="ek-site-btn-sm ek-site-btn-sm--ghost" id="ekSendOtpBtn">' + esc(T('sendOtpBtn')) + '</button>' +
            '<input id="ekOtpInput" placeholder="6-digit OTP" maxlength="6">' +
            '<button type="button" class="ek-site-btn-sm" id="ekVerifyOtpBtn">' + T('verifyClaimBtn') + '</button>' +
          '</div>' +
          '<div style="margin-top:8px"><a href="#" id="ekOtpToPw" style="color:#9F1239;font-weight:600">' + esc(T('orPwSignIn')) + '</a></div>' +
        '</div>';

      $('#ekSendOtpBtn', slot).addEventListener('click', function () {
        demoOtp = '123456';
        toast(T('otpSentToast', { contact: dup.acc.email || dup.maskedPhone }));
      });
      $('#ekVerifyOtpBtn', slot).addEventListener('click', function () {
        var code = ($('#ekOtpInput', slot).value || '').trim();
        if (code !== demoOtp) { toast(T('otpInvalid')); return; }
        signIn(dup.acc);
        returnToCart();
        toast(T('welcomeBack', { name: dup.acc.name }));
      });
      $('#ekOtpToPw', slot).addEventListener('click', function (e) {
        e.preventDefault(); openLogin(true);
      });
      return true;
    }

    if (isGuest) {
      var dupTimer = null;
      function scheduleDupCheck() {
        clearTimeout(dupTimer);
        dupTimer = setTimeout(runDupCheck, 220);
      }
      $('#ekCoPhone', w).addEventListener('blur', runDupCheck);
      $('#ekCoEmail', w).addEventListener('blur', runDupCheck);
      $('#ekCoPhone', w).addEventListener('input', scheduleDupCheck);
      $('#ekCoPhoneCode', w).addEventListener('change', runDupCheck);
      $('#ekCoEmail', w).addEventListener('input', scheduleDupCheck);
      if ($('#ekCoTestOtpBtn', w)) {
        $('#ekCoTestOtpBtn', w).addEventListener('click', function () {
          if (!$('#ekCoName', w).value.trim()) $('#ekCoName', w).value = 'Demo Customer';
          $('#ekCoPhoneCode', w).value = '+60';
          $('#ekCoPhone', w).value = '198765432';
          $('#ekCoEmail', w).value = 'consumer@elken.com';
          runDupCheck();
          toast(T('otpTriggered'));
        });
      }
    }

    // ---- submit checkout (Two-stage activation) ----
    $('#ekCoSubmit', w).addEventListener('click', function () {
      checkAddressChanges(); // Also catch autofill which did not dispatch an input event.
      var del = $('#ekCoDelivery', w).value;
      if (del === 'home_delivery' && unsupportedDestination()) { toast(deliveryAreaNote()); return; }
      var addr1 = ($('#ekCoAddr1', w).value || '').trim();
      var addr2 = $('#ekCoAddr2',w).value.trim();
      var addr3 = $('#ekCoAddr3',w).value.trim();
      var addr4 = $('#ekCoAddr4',w).value.trim();
      var postcode = ($('#ekCoPostcode', w).value || '').trim();
      var city = ($('#ekCoCity', w).value || '').trim();
      var state = $('#ekCoState', w).value;
      var reg = detectRegionFromAddr(state, postcode);
      var ship = calcShipping(t.total, reg, del);
      var fullAddr = [addr1, addr2, addr3, addr4, postcode ? (postcode + ' ' + city) : city, state].filter(Boolean).join(', ');

      if (del === 'home_delivery') {
        if (!addr1) { toast(T('errAddrLine1')); return; }
        if (/p\.?\s*o\.?\s*box/i.test([addr1,addr2,addr3,addr4].join(' '))) { toast(T('errPoBox')); return; }
        if (!/^\d{5}$/.test(postcode)) { toast(T('errPostcode')); return; }
        if (!city) { toast(T('errCity')); return; }
      }

      if (!$('#ekCoPdpaCheck', w).checked) {
        toast(T('errPdpa'));
        return;
      }

      var pendingReg = null;
      var recipName = '';
      var recipPhone = '';

      if (isGuest) {
        var name = ($('#ekCoName', w).value || '').trim();
        var phoneChk = readPhoneField(w, 'ekCoPhone');
        var email = ($('#ekCoEmail', w).value || '').trim().toLowerCase();
        var pw = $('#ekCoPw', w).value || 'elken123';
        if (!name) { toast(T('errName')); return; }
        if (!phoneChk.valid) { toast(T('errPhone')); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast(T('errEmail')); return; }
        if (pw.length < 6) { toast(T('errPwLen')); return; }
        if (runDupCheck()) {
          toast(T('otpExistsTitle', { id: '', role: '' }).replace(/\s*\(\s*·\s*\)/, ''));
          return;
        }
        var sameRecip = $('#ekCoSameRecip', w).checked;
        if (sameRecip) {
          recipName = name;
          recipPhone = phoneChk.phone;
        } else {
          recipName = ($('#ekCoRecipName', w).value || '').trim() || name;
          var rPhoneChk = readPhoneField(w, 'ekCoRecipPhone');
          if (!rPhoneChk.valid) { toast(T('errRecipPhone')); $('#ekCoRecipPhone', w).focus(); return; }
          recipPhone = rPhoneChk.phone;
        }
        pendingReg = {
          name: name, phone: phoneChk.phone, email: email, password: pw,
          referral: checkoutReferral(), useOwnAddress: sameRecip && del === 'home_delivery',
          addrLine1: addr1, addrLine2: addr2, addrLine3: addr3, addrLine4: addr4, postcode: postcode, city: city, state: state,
          address: fullAddr
        };
      } else {
        recipName = ($('#ekCoRecipName', w).value || '').trim() || S.member.name;
        var mPhoneChk = readPhoneField(w, 'ekCoRecipPhone');
        if (!mPhoneChk.valid) { toast(T('errRecipPhone')); $('#ekCoRecipPhone', w).focus(); return; }
        recipPhone = mPhoneChk.phone;
      }

      var beneficiaryId = S.member ? S.member.id : 'PENDING';
      var orderNo = genOrderNo();
      var selC = getSelectedCoupon();
      var disc = calcCouponDiscount(selC, t.total);
      var grandTotal = Math.max(0, t.total - disc) + ship;

      openPaymentGateway({
        orderNo: orderNo,
        isGuest: isGuest,
        pendingReg: pendingReg,
        beneficiaryId: beneficiaryId,
        recipName: recipName,
        recipPhone: recipPhone,
        deliveryMethod: del,
        deliveryLabel: del === 'stockist_pickup' ? $('#ekCoStockist', w).options[$('#ekCoStockist', w).selectedIndex].text : (reg + ' Home Delivery (' + state + ')'),
        region: reg,
        addr: fullAddr,
        addrParts: { addrLine1: addr1, addrLine2: addr2, addrLine3: addr3, addrLine4: addr4, postcode: postcode, city: city, state: state },
        items: t.items,
        subtotal: t.total,
        shippingFee: ship,
        couponId: selC ? selC.id : '',
        couponCode: selC ? selC.code : '',
        couponDiscount: disc,
        totalPaid: grandTotal,
        totalPv: t.pv
      });
    });
  }

  // ---- Stage 2: local payment simulation using the shared tender catalogue ----
  function openPaymentGateway(ctx) {
    var cur = $('.ek-site-modal');
    if (cur) closeModal(cur);

    var catalogue = window.ElkenPaymentMethods;
    if (!catalogue) { toast(regCopy('Payment methods could not load. Reload to try again.','Kaedah bayaran gagal dimuatkan. Muat semula untuk mencuba lagi.','支付方式未能加载，请刷新后重试。')); return; }
    var payHtml = catalogue.render('CASH', S.lang);

    // Keep form nodes only in this document so cancelling payment restores the entered details.
    checkoutDetails = document.createDocumentFragment();
    var root = $('#ekCheckoutRoot');
    while (root.firstChild) checkoutDetails.appendChild(root.firstChild);
    var w = checkoutPanel(T('payTitle'),
      '<div class="ek-site-co">' +
        '<div class="ek-site-co__row"><span>' + esc(T('orderNoUnpaid')) + '</span><b>' + esc(ctx.orderNo) + '</b></div>' +
        '<div class="ek-site-co__row"><span>' + esc(T('totalPayable')) + '</span><b>' + money(ctx.totalPaid) + '</b></div>' +
        '<div class="ek-site-co__row"><span>' + esc(T('accStatus')) + '</span><span>' + esc(ctx.isGuest ? T('pendingConsumer') : S.member.id) + '</span></div>' +
        '<div class="ek-site-sst-note">' + esc(T('sstNote')) + '</div>' +
        '<div class="ek-site-sec-title">' + esc(T('selectPayMethod')) + '</div>' +
        payHtml +
        '<p class="ek-site-co__hint">' + esc(regCopy('Simulation only. No payment will be collected.','Simulasi sahaja. Tiada bayaran akan dikutip.','仅模拟支付，不会实际收款。')) + '</p>' +
        '<button type="button" class="ek-site-modal__primary" id="ekPaySuccess">' + esc(T('paySuccessBtn')) + '</button>' +
        '<button type="button" class="ek-site-btn-sm ek-site-btn-sm--ghost" id="ekPayCancel" style="width:100%;margin-top:10px">' + esc(T('payCancelBtn')) + '</button>' +
      '</div>');

    catalogue.bind(w);
    $('#ekPayCancel', w).addEventListener('click', function () {
      w.replaceChildren(checkoutDetails); checkoutDetails = null;
      var title = $('.co-title', w); document.title = title.textContent + ' · Elken'; title.focus();
      toast(T('payAbandoned'));
    });

    $('#ekPaySuccess', w).addEventListener('click', function () {
      var choice = $('.ek-tenders input:checked', w);
      var payLabel = choice && catalogue.label(choice.value);
      if (!payLabel) { toast(T('selectPayMethod')); return; }
      ctx.paymentLabel = payLabel;

      var activeAcc = null;
      var isConsumerOrder = !!(ctx.isGuest || (S.member && S.member.memberType === 'consumer'));
      if (ctx.isGuest && ctx.pendingReg) {
        var list = registry();
        var assignment = newCustomerSponsor(ctx.pendingReg, list);
        activeAcc = {
          name: ctx.pendingReg.name,
          email: ctx.pendingReg.email,
          phone: ctx.pendingReg.phone,
          password: ctx.pendingReg.password,
          memberId: genMemberId('consumer'),
          memberType: 'consumer',
          level: 'Customer',
          pv: 0,
          country: 'MALAYSIA',
          sponsor: assignment.id,
          sponsorSource: assignment.source,
          pendingSponsorRef: assignment.pendingRef || '',
          addrLine1: ctx.pendingReg.addrLine1,
          addrLine2: ctx.pendingReg.addrLine2,
          addrLine3: ctx.pendingReg.addrLine3,
          addrLine4: ctx.pendingReg.addrLine4,
          postcode: ctx.pendingReg.postcode,
          city: ctx.pendingReg.city,
          state: ctx.pendingReg.state,
          address: ctx.pendingReg.address
        };
        list.push(activeAcc);
        save(REG_KEY, list);
        signIn(activeAcc);
      } else if (S.member) {
        if (!isConsumerOrder) {
          var regList = registry();
          regList.forEach(function (a) {
            if (a.memberId === ctx.beneficiaryId) a.pv = (a.pv || 0) + ctx.totalPv;
          });
          save(REG_KEY, regList);
          if (ctx.beneficiaryId === S.member.id) {
            S.member.pv = (S.member.pv || 0) + ctx.totalPv;
          }
        }
        // A member's order destination is an order snapshot, not a profile update.
        saveMemberProfile(); updateMemberUI();
      }

      if (ctx.couponId && ctx.couponDiscount > 0 && S.member) {
        var rList = registry();
        rList.forEach(function (a) {
          if (a.memberId !== S.member.id) return;
          var cs = ensureMemberCoupons(a);
          cs.forEach(function (c) {
            if (c.id === ctx.couponId) {
              c.status = 'used';
              c.usedAt = new Date().toISOString();
              c.usedOrderNo = ctx.orderNo;
            }
          });
          S.member.coupons = cs;
        });
        save(REG_KEY, rList);
        saveMemberProfile();
      }

      // Use the accepted quote, including for guests who become members after payment.
      var orderItems = ctx.items;

      var orders = ordersList();
      orders.unshift({
        orderNo: ctx.orderNo,
        memberId: activeAcc ? activeAcc.memberId : S.member.id,
        beneficiaryId: activeAcc ? activeAcc.memberId : ctx.beneficiaryId,
        recipName: ctx.recipName || '',
        recipPhone: ctx.recipPhone || '',
        addr: ctx.addr || '',
        deliveryMethod: ctx.deliveryMethod,
        deliveryLabel: ctx.deliveryLabel,
        paymentMethod: choice.value,
        paymentLabel: payLabel,
        market: sg?'SG':'MY', currency:market.currency,
        paymentMode: 'simulation',
        subtotal: ctx.subtotal,
        shippingFee: ctx.shippingFee,
        couponCode: ctx.couponCode || '',
        couponDiscount: ctx.couponDiscount || 0,
        totalPaid: ctx.totalPaid,
        totalPv: isConsumerOrder ? 0 : ctx.totalPv,
        purchasedAsConsumer: isConsumerOrder,
        items: orderItems,
        status: 'paid',
        createdAt: new Date().toISOString()
      });
      save(ORD_KEY, orders);

      S.cart = []; persistStoreCart(); updateBadges(); closeDrawer();
      checkoutDetails = null;
      openOrderSuccessPage(ctx, activeAcc, isConsumerOrder);
    });
  }

  function openOrderSuccessPage(ctx, newConsumer, isConsumerOrder) {
    var cur = $('.ek-site-modal');
    if (cur) closeModal(cur);

    var consumerCard = newConsumer
      ? '<div class="ek-site-success-card">' +
          '<h4>' + esc(T('conActivated')) + '</h4>' +
          '<div>' + T('conActivatedSub') + '</div>' +
          '<div class="ek-site-id-pill">' + esc(newConsumer.memberId) + '</div>' +
        '</div>'
      : '';

    var couponRow = ctx.couponDiscount > 0
      ? '<div class="ek-site-co__row"><span>' + esc(T('couponDiscount')) + (ctx.couponCode ? ' (' + esc(ctx.couponCode) + ')' : '') + '</span><b style="color:#047857">-' + money(ctx.couponDiscount) + '</b></div>'
      : '';

    var bvRow = !isConsumerOrder
      ? '<div class="ek-site-co__row"><span>' + esc(T('bvCredited')) + '</span><b>+' + ctx.totalPv.toLocaleString() + ' BV</b></div>'
      : '';

    var w = checkoutPanel(T('orderConfirmed'),
      consumerCard +
      '<div class="ek-site-co__row"><span>' + esc(T('orderNo')) + '</span><b>' + esc(ctx.orderNo) + '</b></div>' +
      '<div class="ek-site-co__row"><span>' + esc(T('paymentMethod')) + '</span><span>' + esc(ctx.paymentLabel || '—') + '</span></div>' +
      couponRow +
      '<div class="ek-site-co__row"><span>' + esc(T('totalPaid')) + '</span><b>' + money(ctx.totalPaid) + '</b></div>' +
      bvRow +
      '<div class="ek-site-co__row"><span>' + esc(T('delivery')) + '</span><span>' + esc(ctx.deliveryLabel) + '</span></div>' +
      '<div class="ek-site-sst-note">' + esc(T('sstNote')) + '</div>' +
      '<button type="button" class="ek-site-modal__primary" id="ekDoneBtn" style="margin-top:16px">' + esc(T('done')) + '</button>');

    $('#ekDoneBtn', w).addEventListener('click', function () { goTo(isShopSide()?shopAccountHref():asset('account/index.html')); });
  }

  // ---- toast ----
  var toastTimer = null;
  function toast(msg) {
    var t = $('.ek-site-toast');
    if (!t) { t = document.createElement('div'); t.className = 'ek-site-toast'; t.setAttribute('role','status'); t.setAttribute('aria-live','polite'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 3000);
  }

  // ---- Ordinary storefront. The enrolment shop has its own catalogue, cart and activation gate. ----
  var catalog = null, catalogState = {cat:'All',q:''};
  function storeHref(){return asset('shop/');}
  function openCatalog(){goTo(storeHref());}
  var memberShelf={slide:0,sort:'default',epp:false,panel:false};
  var spotlights=[['Cyanor Spiru','2026/12/elken-home-hero-02-cyanor-spiru-v3.webp','Cyanor Spiru'],['Siltera','2026/12/elken-home-hero-04-siltera-v3.webp','Siltera'],['Elken Spirulina','2026/11/elken-home-hero-06-spirulina.webp','Spirulina']];
  if(sg)spotlights=[['Elken Spirulina','2026/11/elken-home-hero-06-spirulina.webp','Spirulina'],['Calmag','2026/11/elken-calmag-hero-std.webp','Calmag']];
  function paintMemberSpotlight(){
    var frame=$('#memberSlideLink',catalog);if(!frame)return;
    var item=spotlights[memberShelf.slide],img=$('#memberSlideArt',catalog);img.src=asset('wp-content/uploads/'+item[1]);img.alt=item[0];
    var dest=PRODUCTS.find(function(p){return p.name.toLowerCase().includes(item[2].toLowerCase());});frame.href=dest?productHref(dest.id):'#shelf';
    $('#memberSlideLabel',catalog).textContent=item[0];var dots=$('#memberDots',catalog);if(!dots.children.length)spotlights.forEach(function(slide,i){var btn=document.createElement('button');btn.type='button';btn.setAttribute('aria-label',slide[0]);btn.onclick=function(){memberShelf.slide=i;paintMemberSpotlight();};dots.appendChild(btn);});Array.from(dots.children).forEach(function(btn,i){btn.setAttribute('aria-pressed',String(i===memberShelf.slide));});
  }
  function syncMemberPanel(){var btn=$('#memberFilterBtn',catalog),panel=$('#memberFilterPanel',catalog);if(!btn||!panel)return;panel.hidden=!canSeeBv()||!memberShelf.panel;btn.setAttribute('aria-expanded',String(!panel.hidden));$('#memberEppOnly',panel).checked=memberShelf.epp;$('#memberSort',panel).value=memberShelf.sort;}
  function storeText(key){
    if(sg){var local={eyebrow:'ELKEN · SINGAPORE',title:canSeeBv()?regCopy('Singapore Member eShop','e-Kedai Ahli Singapura','新加坡会员商城'):regCopy('Singapore Shop','Kedai Singapura','新加坡商城'),lead:regCopy('Explore our Singapore demo selection. Prices are illustrative, in SGD.','Terokai pilihan demo Singapura. Harga contoh dalam SGD.','浏览新加坡精选演示商品，示例价格以 SGD 计。'),notice:regCopy('Singapore demo · Sample prices in SGD','Demo Singapura · Harga contoh dalam SGD','新加坡演示 · SGD 示例价格'),market:regCopy('Singapore · SGD','Singapura · SGD','新加坡 · SGD')};if(local[key])return local[key];}
    var extras={news:['Member notice','Notis ahli','会员公告'],notice:['Prices in MYR · BV shown per item','Harga dalam MYR · BV bagi setiap item','以 MYR 计价 · BV 按件显示'],collections:['Collections','Koleksi','商品分类'],filter:['Filters','Penapis','筛选'],eppOnly:['EPP-labelled items','Produk berlabel EPP','只看标有 EPP 的商品'],sort:['Sort','Susunan','排序'],recommended:['Featured','Pilihan','推荐'],low:['Price: low to high','Harga: rendah ke tinggi','价格从低到高'],high:['Price: high to low','Harga: tinggi ke rendah','价格从高到低']};
    if(extras[key])return extras[key][S.lang==='cn'?2:S.lang==='bm'?1:0];
    var memberCopy={eyebrow:['ELKEN · MEMBER ESHOP','ELKEN · E-KEDAI AHLI','ELKEN · 会员专区'],shop:['Member eShop','e-Kedai Ahli','会员商城'],title:['Member eShop','e-Kedai Ahli','会员商城'],lead:['Shop with your member prices and see the BV for each eligible product.','Beli pada harga ahli dan lihat BV bagi produk yang layak.','查看会员专属价格，以及适用商品可获得的 BV。'],products:['Member catalogue','Katalog ahli','会员商品目录'],browse:['Browse products','Lihat produk','浏览商品'],orders:['My orders','Pesanan saya','我的订单'],identity:['Signed in with Elken','Dilogi masuk dengan Elken','已使用 Elken 账号登录'],market:['Malaysia · MYR','Malaysia · MYR','马来西亚 · MYR']};
    if(memberShopEligible(S.member)&&memberCopy[key])return memberCopy[key][S.lang==='cn'?2:S.lang==='bm'?1:0];
    if(key==='eyebrow')return 'ELKEN · MALAYSIA';
    return {home:['Home','Laman utama','首页'],shop:['Shop','Kedai','商城'],title:['Elken Shop','Kedai Elken','Elken 商城'],lead:['Browse health, beauty and everyday essentials.','Terokai pilihan kesihatan, kecantikan dan keperluan harian.','选购健康、美容及日常生活用品。'],products:['Product catalogue','Katalog produk','商品目录'],reset:['Clear filters','Kosongkan penapis','清除筛选'],search:['Search products','Cari produk','搜索商品'],add:['Add to cart','Tambah ke troli','加入购物车'],skip:['Skip to products','Ke senarai produk','跳至商品列表'],categories:['Categories','Kategori','商品分类'],count:['products','produk','件商品']}[key][S.lang==='cn'?2:S.lang==='bm'?1:0];}
  function updateStoreCopy(){if(!catalog)return;
    var memberMode=memberShopEligible(S.member);
    catalog.dataset.storeMode=memberMode?'member':'retail';
    $$('[data-member-only]',catalog).forEach(function(el){el.hidden=!memberMode;});
    var number=$('#ekStoreMemberNumber',catalog);if(number)number.textContent=memberMode?'Member ID · '+S.member.id:'';
    $$('[data-member-copy]',catalog).forEach(function(el){el.textContent=memberMode?storeText(el.dataset.memberCopy):'';});
    if(memberMode)paintMemberSpotlight();else {memberShelf.panel=false;memberShelf.epp=false;memberShelf.sort='default';memberShelf.slide=0;}syncMemberPanel();
    document.title=storeText('title')+' · '+market.name;document.documentElement.lang=S.lang==='cn'?'zh-Hans':S.lang==='bm'?'ms':'en';$$('[data-store-copy]').forEach(function(el){el.textContent=storeText(el.dataset.storeCopy);});$('#ekCatSearch',catalog).placeholder=T('searchPh');$('#ekCatCats',catalog).setAttribute('aria-label',storeText('categories'));var cartButton=$('.ek-site-cart');if(cartButton){cartButton.title=T('cart');cartButton.setAttribute('aria-label',T('cart'));}}
  function readStoreFilters(){var p=new URLSearchParams(location.search),cat=p.get('category');catalogState.cat=PRODUCTS.some(function(x){return x.category===cat;})?cat:'All';catalogState.q=(p.get('q')||'').slice(0,150);$('#ekCatSearch',catalog).value=catalogState.q;}
  function saveStoreFilters(){var u=new URL(location.href);if(catalogState.cat==='All')u.searchParams.delete('category');else u.searchParams.set('category',catalogState.cat);if(catalogState.q.trim())u.searchParams.set('q',catalogState.q.trim());else u.searchParams.delete('q');history.replaceState(null,'',u.pathname+u.search+u.hash);}
  function bootStore(){if(catalog)return;catalog=$('#ekStoreRoot');if(!catalog)return;readStoreFilters();updateStoreCopy();renderCatalog();
    $('#ekCatSearch',catalog).addEventListener('input',function(){catalogState.q=this.value;saveStoreFilters();renderCatalog();});
    var filterBtn=$('#memberFilterBtn',catalog);if(filterBtn){filterBtn.onclick=function(){memberShelf.panel=!memberShelf.panel;syncMemberPanel();};$('#memberEppOnly',catalog).onchange=function(){memberShelf.epp=this.checked;renderCatalog();};$('#memberSort',catalog).onchange=function(){memberShelf.sort=this.value;renderCatalog();};}
    $('#storeClear',catalog).onclick=function(){memberShelf.epp=false;memberShelf.sort='default';syncMemberPanel();catalogState={cat:'All',q:''};var inp=$('#ekCatSearch',catalog);inp.value='';saveStoreFilters();renderCatalog();inp.focus();};
    window.addEventListener('popstate',function(){readStoreFilters();renderCatalog();});
  }
  function renderCatalog() {
    var cats = ['All'];
    PRODUCTS.forEach(function (p) { if (p.category && cats.indexOf(p.category) < 0) cats.push(p.category); });
    var catsEl = $('#ekCatCats', catalog);
    var focusedCat=catsEl.contains(document.activeElement)?document.activeElement.getAttribute('data-cat'):null;
    catsEl.innerHTML = cats.map(function (c) {
      var label = c === 'All' ? T('allCats') : c;
      return '<button type="button" class="ek-site-cat' + (catalogState.cat === c ? ' is-on' : '') +
        '" aria-pressed="'+String(catalogState.cat===c)+'" data-cat="' + esc(c) + '">' + esc(label) + '</button>';
    }).join('');
    $$('.ek-site-cat', catsEl).forEach(function (b) {
      if(focusedCat===b.dataset.cat)b.focus({preventScroll:true});
      b.addEventListener('click', function () { catalogState.cat = b.getAttribute('data-cat'); saveStoreFilters();renderCatalog(); });
    });

    var query=catalogState.q.trim().toLowerCase();
    var list = visibleProducts().filter(function (p) {
      if(canSeeBv()&&memberShelf.epp&&!p.uatEppBadge)return false;
      if (catalogState.cat !== 'All' && p.category !== catalogState.cat) return false;
      if (query && (p.name+' '+p.id).toLowerCase().indexOf(query) < 0) return false;
      return true;
    });
    if(canSeeBv()&&memberShelf.sort!=='default'){var dir=memberShelf.sort==='asc'?1:-1;list.sort(function(a,b){return dir*(a.dealer-b.dealer);});}
    $('#storeResult',catalog).textContent=list.length+' '+storeText('count');$('#storeClear',catalog).hidden=catalogState.cat==='All'&&!query&&!memberShelf.epp&&memberShelf.sort==='default';
    var body = $('#ekCatBody', catalog);
    if (!list.length) {
      body.innerHTML = '<div class="ek-site-empty">' + ICON.search + '<p>' + esc(T('noProd')) + '</p><span>' + esc(T('noProdSub')) + '</span></div>';
      return;
    }
    body.innerHTML = '<div class="ek-site-grid">' + list.map(function (p) {
      var unit = cartUnitPrice(p, S.member);
      var href = productHref(p.id);
      return '<article class="ek-site-card">' +
        '<a class="ek-site-card__img" href="' + esc(href) + '">' +
          (canSeeBv()&&p.uatEppBadge?'<span class="member-epp" title="'+esc(regCopy('UAT sample label; not financing approval','Label contoh UAT; bukan kelulusan pembiayaan','UAT 样例标签，非分期审批'))+'">EPP</span>':'')+
          (p.image ? '<img src="' + esc(asset(p.image)) + '" alt="' + esc(p.name) + '" loading="lazy">' : ICON.bag) + '</a>' +
        '<div class="ek-site-card__cat">' + esc(p.category || '') + '</div>' +
        '<a class="ek-site-card__name" href="' + esc(href) + '">' + esc(p.name) + '</a>' +
        (canSeeBv()?'<div class="member-values ek-site-card__price"><div class="member-value"><small><span class="sr">'+esc(T('cartMember'))+' · </span>'+market.currency+'</small><b>'+esc(Number(unit).toLocaleString('en',{minimumFractionDigits:2,maximumFractionDigits:2}))+'</b></div><div class="member-value"><span>BV</span><b class="pv">'+(Number.isFinite(p.pv)?p.pv.toFixed(2):'—')+'</b></div></div>':
          '<div class="ek-site-card__price"><b>'+esc(money(unit))+'</b><small>'+esc(T('cartRetail'))+'</small></div>') +
        '<div class="ek-site-card__foot">' +
          (unit != null
            ? '<button type="button" class="ek-site-card__add" data-add="' + esc(p.id) + '" aria-label="'+esc(storeText('add')+' · '+p.name)+'">' + ICON.plus + '<span>'+esc(storeText('add'))+'</span></button>'
            : '') +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
    $$('[data-add]', body).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        addToCart(b.getAttribute('data-add'), 1);
      });
    });
  }

  // Keep native anchors so desktop, mobile, keyboard and open-in-new-tab all work.
  function bindShopNav() {
    $$('a[href="#shop"],a[href="/shop/"],a[href$="/shop/"]').forEach(function(a){if(a.hasAttribute('data-ek-store-link'))return;var url=new URL(a.href,location.href);if(url.origin!==location.origin)return;a.setAttribute('href',storeHref());a.setAttribute('data-ek-store-link','');});
  }

  // ---- Lightweight Member Account Page (/account/) ----
  var accountTabs = ['overview','orders','profile','addresses','security','coupons','upgrade'];
  function accountTabFromUrl(){var key=location.hash.slice(1);return accountTabs.includes(key)?key:'overview';}
  var acctTab = accountTabFromUrl();
  var orderFilter={}, ordersPerPage=10;
  // Read-only fixtures: never put these into ordersList(), receipts or account balances.
  function accountOrderHistory(m,account){
    var key=(sg?'SG:':'MY:')+m.id;
    if(!orderFilter.key||orderFilter.key!==key){
      var demo=['ELK12345','CON90001','CON90002'].includes((account&&account.legacyCustomerId)||m.id);
      try{var savedSamples=sessionStorage.getItem('ek_show_sample_orders:'+key);if(savedSamples!==null)demo=savedSamples==='true';}catch(e){}
      orderFilter={key:key,q:'',state:'all',cycle:'',page:1,samples:demo};
    }
    var orders=ordersList().filter(function(o){return (o.market||'MY')===(sg?'SG':'MY')&&(o.memberId===m.id||o.beneficiaryId===m.id);});
    if(orderFilter.samples&&PRODUCTS.length){
      var states=['pending_payment','processing','shipped','completed','cancelled'];
      var today=new Date().setHours(0,0,0,0),consumer=m.memberType==='consumer';
      var catalog=PRODUCTS.filter(function(p){return p.image;});if(!catalog.length)catalog=PRODUCTS;
      for(var i=0;i<60;i++){
        var status=states[i%states.length],paid=status!=='pending_payment'&&status!=='cancelled';
        var created=new Date(today-((i*2+1)*24-(9+i%10))*3600000).toISOString();
        var items=[],subtotal=0,pv=0;
        for(var j=0;j<Math.min(1+i%3,catalog.length);j++){
          var p=catalog[(i*7+j)%catalog.length],qty=1+(i+j)%2,unit=cartUnitPrice(p,m);
          items.push({id:p.id,name:p.name,qty:qty,image:p.image,unitPrice:unit,pv:p.pv||0});
          subtotal+=qty*unit;pv+=qty*(p.pv||0);
        }
        subtotal=Math.round(subtotal*100)/100;
        var pickup=!sg&&i%4===0&&status!=='shipped';
        var shipping=sg||pickup?0:calcShipping(subtotal,'WM','home_delivery');
        var amount=Math.round((subtotal+shipping)*100)/100;
        orders.push({sample:true,orderNo:'DEMO-'+(sg?'SG':'MY')+'-'+String(1001+i),status:status,
          createdAt:created,paidAt:paid?created:null,payCycle:paid?'PC-'+created.slice(0,7):'',
          paymentLabel:paid?['Visa','Mastercard',sg?'PayNow':'FPX'][i%3]:'—',
          deliveryMethod:pickup?'stockist_pickup':'home_delivery',deliveryLabel:pickup?T('stockistPickup'):T('homeDelivery'),
          addr:pickup?STOCKISTS[0].name:sg?'Singapore':'Subang Jaya, Selangor',recipName:regCopy('Demo shopper','Pembeli demo','示例用户'),
          items:items,subtotal:subtotal,shippingFee:shipping,totalPaid:paid?amount:0,orderAmount:amount,
          totalPv:paid&&!consumer?pv:0,purchasedAsConsumer:consumer});
      }
    }
    return orders.sort(function(a,b){return (Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0);});
  }
  function changeAccountTab(key){
    if(!accountTabs.includes(key))return;
    if(key!==acctTab || location.hash!=='#'+key)history.pushState(null,'','#'+key);
    acctTab=key;renderAccountPage();var title=$('#ekAccountTitle');if(title)title.focus({preventScroll:true});window.scrollTo(0,0);
  }
  function orderState(o){
    var raw=String(o.status||'').toLowerCase();
    if(['paid','complete','completed','delivered'].includes(raw))return 'done';
    if(['pending','pending_payment','awaiting_payment'].includes(raw))return 'pending';
    if(['processing','packing'].includes(raw))return 'processing';
    if(['shipped','in_transit'].includes(raw))return 'shipped';
    if(['cancelled','canceled','abandoned','closed'].includes(raw))return 'cancelled';
    return 'other';
  }
  function stateName(k){return {all:regCopy('All','Semua','全部'),done:regCopy('Completed','Selesai','已完成'),pending:regCopy('Awaiting payment','Menunggu bayaran','待付款'),processing:regCopy('Processing','Dalam proses','处理中'),shipped:regCopy('Shipped','Dihantar','已发货'),cancelled:regCopy('Cancelled','Dibatalkan','已取消'),other:regCopy('Unspecified','Tidak dinyatakan','未标注')}[k];}
  function orderCycle(o){
    if(o.payCycle)return String(o.payCycle);
    // Demo orders have no external settlement calendar. Only simulated payments use their local payment month.
    var d=Date.parse(o.paidAt||o.createdAt);return o.paymentMode==='simulation'&&Number.isFinite(d)?'PC-'+new Date(d+8*3600000).toISOString().slice(0,7):'';
  }
  function renderAccountOrders(list,member,recent){
    var empty=recent?regCopy('No recent orders','Tiada pesanan terkini','暂无最近订单'):regCopy('No matching orders','Tiada pesanan sepadan','没有符合条件的订单');
    return '<div class="ua-order-list">'+list.map(function(o){
      var items=Array.isArray(o.items)?o.items:[],first=items[0]||{},p=prod(first.id)||{},photo=first.image||p.image||'',state=orderState(o),cycle=orderCycle(o),count=items.reduce(function(n,it){return n+(Number(it.qty)||0);},0);
      var date=o.createdAt?String(o.createdAt).slice(0,10):'';
      var credited=member&&!o.purchasedAsConsumer&&o.totalPv!=null&&state!=='cancelled'&&state!=='pending';
      return '<article class="ua-order" data-state="'+state+'" data-cycle="'+esc(cycle)+'"><div class="ua-order-lead">'+
        (photo?'<img loading="lazy" src="'+esc(asset(photo))+'" alt="">':'<span class="ua-no-img" aria-hidden="true">'+ICON.bag+'</span>')+
        '<div><b>'+esc(o.orderNo)+'</b><span>'+esc(first.name||T('orderItems'))+'</span><small>'+esc([date,cycle,first.id].filter(Boolean).join(' · '))+'</small></div></div>'+
        '<div class="ua-order-value"><strong>'+esc(money(o.orderAmount!=null?o.orderAmount:o.totalPaid))+'</strong><small>'+esc(count?'× '+count:'')+(credited?' · '+esc(Number(o.totalPv).toFixed(2))+' BV':'')+'</small></div>'+
        '<div class="ua-order-end"><span class="ua-state ua-state-'+state+'">'+esc(stateName(state))+'</span><button type="button" class="ua-link" data-order-detail="'+esc(o.orderNo)+'">'+esc(T('viewDetail'))+' ›</button>'+
        (!recent&&!o.sample&&state==='done'?'<button type="button" class="ua-link" data-order-invoice="'+esc(o.orderNo)+'">'+esc(T('downloadInvoice'))+'</button>':'')+'</div></article>';
    }).join('')+'<p class="ua-empty" role="status"'+(list.length?' hidden':'')+'>'+esc(empty)+'</p></div>';
  }
  function accountOrderTools(orders){
    var cycles=Array.from(new Set(orders.map(orderCycle).filter(Boolean))).sort().reverse();if(!cycles.includes(orderFilter.cycle))orderFilter.cycle='';
    var hint=regCopy('Search order number or product','Cari nombor pesanan atau produk','搜索订单号或商品');
    var states=['all','pending','processing','shipped','done','cancelled'];
    if(orders.some(function(o){return orderState(o)==='other';}))states.push('other');
    if(!states.includes(orderFilter.state))orderFilter.state='all';
    return '<div class="ua-order-tools"><div class="ua-states">'+states.map(function(k){
      return '<button type="button" data-order-state="'+k+'" aria-pressed="'+(k===orderFilter.state)+'">'+esc(stateName(k))+' <small></small></button>';
    }).join('')+'</div><div class="ua-search-line"><label>'+esc(regCopy('Search','Cari','搜索'))+'<input id="uaOrderSearch" type="search" placeholder="'+esc(hint)+'" value="'+esc(orderFilter.q)+'"></label><label>'+esc(regCopy('Pay cycle','Kitaran bayaran','支付周期'))+'<select id="uaOrderCycle"><option value="">'+esc(stateName('all'))+'</option>'+cycles.map(function(c){return '<option'+(c===orderFilter.cycle?' selected':'')+'>'+esc(c)+'</option>';}).join('')+'</select></label></div>'+
      '<label class="ua-demo-toggle"><input type="checkbox" id="uaSamples"'+(orderFilter.samples?' checked':'')+'> '+esc(regCopy('Show demo orders','Tunjuk pesanan demo','显示示例订单'))+'</label></div>'+
      '<div id="uaResults" tabindex="-1"></div><div class="ua-order-pages"><output aria-live="polite"></output><button type="button" data-page="-1">‹ '+esc(regCopy('Previous','Sebelumnya','上一页'))+'</button><span></span><button type="button" data-page="1">'+esc(regCopy('Next','Seterusnya','下一页'))+' ›</button></div>';
  }
  function bindAccountOrderTools(root,orders,member,bindActions){
    var input=$('#uaOrderSearch',root),cycle=$('#uaOrderCycle',root);
    if(!input){bindActions(root);return;}
    var states=$$('[data-order-state]',root),results=$('#uaResults',root),pages=$('.ua-order-pages',root);
    var entries=orders.map(function(o){
      var items=Array.isArray(o.items)?o.items:[];
      return {order:o,state:orderState(o),cycle:orderCycle(o),search:[o.orderNo].concat(items.map(function(it){return (it.name||'')+' '+(it.id||'');})).join(' ').toLowerCase()};
    });
    function apply(page){
      var q=orderFilter.q.trim().toLowerCase();
      var found=entries.filter(function(x){return (!orderFilter.cycle||x.cycle===orderFilter.cycle)&&x.search.includes(q);});
      states.forEach(function(b){
        var k=b.dataset.orderState;
        b.setAttribute('aria-pressed',String(k===orderFilter.state));
        $('small',b).textContent=k==='all'?found.length:found.filter(function(x){return x.state===k;}).length;
      });
      if(orderFilter.state!=='all')found=found.filter(function(x){return x.state===orderFilter.state;});
      var last=Math.max(1,Math.ceil(found.length/ordersPerPage));
      orderFilter.page=Math.max(1,Math.min(page,last));
      var start=(orderFilter.page-1)*ordersPerPage,end=Math.min(start+ordersPerPage,found.length);
      results.innerHTML=renderAccountOrders(found.slice(start,end).map(function(x){return x.order;}),member,false);
      bindActions(results);
      pages.hidden=last===1;
      $('output',pages).textContent=(start+1)+'–'+end+' / '+found.length;
      $('span',pages).textContent=orderFilter.page+' / '+last;
      $('[data-page="-1"]',pages).disabled=orderFilter.page===1;
      $('[data-page="1"]',pages).disabled=orderFilter.page===last;
    }
    input.oninput=function(){orderFilter.q=this.value;apply(1);};
    cycle.onchange=function(){orderFilter.cycle=this.value;apply(1);};
    states.forEach(function(b){b.onclick=function(){orderFilter.state=b.dataset.orderState;apply(1);};});
    $('#uaSamples',root).onchange=function(){
      orderFilter.samples=this.checked;orderFilter.page=1;orderFilter.cycle='';
      try{sessionStorage.setItem('ek_show_sample_orders:'+orderFilter.key,String(this.checked));}catch(e){}
      renderAccountPage();$('#uaSamples',root).focus({preventScroll:true});
    };
    $$('[data-page]',pages).forEach(function(b){b.onclick=function(){
      apply(orderFilter.page+Number(b.dataset.page));results.focus({preventScroll:true});results.scrollIntoView({block:'start'});
    };});
    apply(orderFilter.page);
  }
  var couponFilter = 'all', couponFamily = 'regular';
  // Local prototype reward catalogue. PRP is independent of BV and cash.
  var PRP_OFFERS = [{id:'p10',cost:100,value:10,minSpend:50},{id:'p25',cost:250,value:25,minSpend:100},{id:'p50',cost:500,value:50,minSpend:200}];
  function prpPoints(acc) {
    if (!acc) return 0;
    if (acc.prpBalance == null) return ({ELK12345:600, CON90001:180})[acc.memberId || acc.id] || 0;
    var n=Number(acc.prpBalance); return Number.isSafeInteger(n) && n>0 ? n : 0;
  }
  function couponState(c) { return c.status==='used' ? 'used' : (c.status==='expired'||isCouponExpired(c)) ? 'expired' : 'available'; }
  function prpName(c) { return c.family==='prp' ? T('rw_voucher',{n:c.value}) : c.title; }
  function openPrpExchange() {
    if (!S.member || $('.ek-prp-dialog')) return;
    var id=S.member.id, selected='', busy=false;
    var w=modalShell(T('rw_choice'),'<div class="ek-prp-dialog-body"></div>',true);
    w.classList.add('ek-prp-dialog');w.setAttribute('role','dialog'); w.setAttribute('aria-modal','true');w.setAttribute('aria-label',T('rw_choice'));
    var body=$('.ek-prp-dialog-body',w);
    function draw(message) {
      var acc=registry().find(function(x){return x.memberId===id;});var bal=prpPoints(acc);
      var pick=PRP_OFFERS.find(function(o){return o.id===selected && o.cost<=bal;});if(!pick)selected='';
      var any=PRP_OFFERS.some(function(o){return o.cost<=bal;});
      body.innerHTML='<div class="ek-prp-total"><span>'+esc(T('rw_balance'))+'</span><strong>'+bal.toLocaleString()+' PRP</strong></div><p class="ek-prp-note">'+esc(T('rw_rules'))+'</p><fieldset class="ek-prp-options"><legend class="ek-prp-sr">'+esc(T('rw_choice'))+'</legend>'+PRP_OFFERS.map(function(o){var ok=bal>=o.cost;return '<label class="ek-prp-option'+(ok?'':' is-short')+(o.id===selected?' is-picked':'')+'"><input type="radio" name="prp-offer" value="'+o.id+'" '+(ok?'':'disabled ')+(o.id===selected?'checked':'')+'><span><b>'+esc(T('rw_voucher',{n:o.value}))+'</b><small>'+esc(T('couponMinSpend',{min:money(o.minSpend)}))+'</small></span><span class="ek-prp-cost"><b>'+o.cost+' PRP</b><small>'+esc(ok?T('rw_ready'):T('rw_short',{n:o.cost-bal}))+'</small></span></label>';}).join('')+'</fieldset><p class="ek-prp-note" role="status" aria-live="polite">'+esc(message || (pick?T('rw_after')+': '+(bal-pick.cost).toLocaleString()+' PRP':any?T('rw_choose'):T('rw_none')))+'</p><div class="ek-prp-cta"><button type="button" class="ek-site-btn-sm ek-site-btn-sm--ghost" data-prp-cancel>'+esc(T('rw_cancel'))+'</button><button type="button" class="ek-site-btn-sm" data-prp-confirm '+(!pick||busy?'disabled':'')+'>'+esc(T('rw_confirm'))+'</button></div>';
      $$('input[name="prp-offer"]',body).forEach(function(input){input.onchange=function(){selected=input.value;draw();$('input:checked',body).focus();};});
      $('[data-prp-cancel]',body).onclick=function(){closeModal(w);};
      $('[data-prp-confirm]',body).onclick=function(){if(busy||!selected)return;busy=true;this.disabled=true;
        function commit(){if(!w.isConnected||!S.member||S.member.id!==id)return;var list=registry(),a=list.find(function(x){return x.memberId===id;});var live=load('ek_site_member',null);var o=PRP_OFFERS.find(function(x){return x.id===selected;});
          if(!a||!live||live.id!==id||!o){busy=false;draw(T('rw_failed'));return;}
          var balance=prpPoints(a);if(balance<o.cost){busy=false;draw(T('rw_short',{n:o.cost-balance}));return;}
          var couponList=ensureMemberCoupons(a),stamp=new Date(),expiry=new Date(stamp);expiry.setDate(expiry.getDate()+29);var day=expiry.getFullYear()+'-'+('0'+(expiry.getMonth()+1)).slice(-2)+'-'+('0'+expiry.getDate()).slice(-2);var serial=stamp.getTime().toString(36).toUpperCase()+'-'+couponList.length.toString(36).toUpperCase();
          couponList.unshift({id:'CPN-PRP-'+serial,code:'PRP'+o.value+'-'+serial,title:'RM '+o.value+' PRP Voucher',family:'prp',type:'fixed',value:o.value,minSpend:o.minSpend,status:'available',expiry:day,prpCost:o.cost,redeemedAt:stamp.toISOString()});a.prpBalance=balance-o.cost;
          // One registry write commits the debit and voucher together; never report an unsaved redemption.
          try {localStorage.setItem(REG_KEY,JSON.stringify(list));}catch(e){busy=false;draw(T('rw_failed'));return;}
          S.member.prpBalance=a.prpBalance;S.member.coupons=couponList;save('ek_site_member',S.member);couponFamily='prp';couponFilter='available';closeModal(w);changeAccountTab('coupons');var active=$('[data-family="prp"]');if(active)active.focus();toast(T('rw_done'));
        }
        if(navigator.locks && navigator.locks.request){navigator.locks.request('elken-prp-wallet',commit).catch(function(){busy=false;if(w.isConnected)draw(T('rw_failed'));});}else commit();
      };
    }
    draw();var box=$('.ek-site-modal__box',w);box.setAttribute('tabindex','-1');box.focus();
    w.addEventListener('keydown',function(e){if(e.key!=='Tab')return;var nodes=$$('button:not([disabled]),input:not([disabled])',w);if(e.shiftKey && (document.activeElement===nodes[0]||document.activeElement===box)){e.preventDefault();nodes[nodes.length-1].focus();}else if(!e.shiftKey && document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0].focus();}});
  }
  // Direct referral BV is derived from merchandise retail value, never charged price or personal BV.
  function directRetailCredits(directs,orders){
    var rows=new Map(),seen=new Set();
    directs.forEach(function(a){rows.set(a.memberId,{cents:0,estimated:false,missing:false});});
    orders.concat(directs.map(function(a){return a.registrationOrder;})).forEach(function(o){
      if(!o)return;
      var row=rows.get(o.beneficiaryId||o.memberId);if(!row)return;
      var key=o.orderNo&&JSON.stringify([o.memberId,o.orderNo]);if(key&&seen.has(key))return;if(key)seen.add(key);
      if(o.status!=='paid')return;
      var items=o.items;if(!Array.isArray(items)||!items.length){
        // Old Customer receipts used retail merchandise subtotal before discount and shipping.
        if(o.purchasedAsConsumer===true&&Number.isFinite(o.subtotal)&&o.subtotal>=0)row.cents+=Math.round(o.subtotal*100);
        else row.missing=true;return;
      }
      items.forEach(function(it){
        if(!it||!Number.isSafeInteger(it.qty)||it.qty<=0){row.missing=true;return;}
        var price=it.retailUnitPrice;
        if(price==null){
          // Customer purchases and single-price enrolment packs were sold at their listed price.
          if(o.purchasedAsConsumer===true||o.kind==='registration')price=it.unitPrice;
          else {var p=prod(it.id);price=p&&p.retail;if(publishedPrice(price))row.estimated=true;}
        }
        if(!publishedPrice(price)){row.missing=true;return;}
        row.cents+=Math.round(price*100)*it.qty;
      });
    });
    return rows;
  }
  function formatDirectCredit(row){
    if(row.missing)return regCopy('Pending retail price','Menunggu harga runcit','零售价待核实');
    var bv=(row.cents*3/1000).toLocaleString(S.lang==='cn'?'zh-CN':S.lang==='bm'?'ms-MY':'en-MY',{maximumFractionDigits:3});
    return bv+' BV'+(row.estimated?' · '+regCopy('Est. at current retail','Anggaran harga runcit semasa','按现零售价估算'):'');
  }
  // A paid, same-number upgrade lives in the account record. A suspended tab may
  // still have an older login snapshot, even after another tab completed payment.
  function completedUpgrade(acc,session){
    var o=acc && acc.registrationOrder;
    return !!(session && acc && acc.memberId===session.id && acc.memberType==='distributor' && acc.upgradeStatus==='completed' && o && o.status==='paid' && o.memberId===session.id);
  }
  function readCurrentMembership(){
    var session=load('ek_site_member',null);
    if(!session || !session.id)return session;
    var list=load(REG_KEY,[]), acc=Array.isArray(list)&&list.find(function(a){return a.memberId===session.id;});
    if(!completedUpgrade(acc,session))return session;
    var level=acc.level||'Member',pv=Number(acc.pv)||0;
    if(session.memberType!==acc.memberType || session.upgradeStatus!=='completed' || session.level!==level || session.pv!==pv){
      Object.assign(session,{memberType:acc.memberType,upgradeStatus:'completed',level:level,pv:pv});
      save('ek_site_member',session);
    }
    return session;
  }
  function couponDetails(c,value,terms){
    var rows=[
      [regCopy('Type','Jenis','券种'),T(c.family==='prp'?'rw_prp':'rw_regular')],
      [regCopy('Discount','Diskaun','优惠金额'),value],
      [regCopy('Terms','Syarat','使用条件'),terms]
    ];
    if(c.usedAt)rows.push([regCopy('Used on','Tarikh digunakan','使用日期'),String(c.usedAt).slice(0,10)]);
    if(c.usedOrderNo)rows.push([T('orderNo'),c.usedOrderNo]);
    if(couponState(c)==='available')rows.push([regCopy('How to use','Cara guna','使用方式'),regCopy('One voucher per order. Shipping is excluded.','Satu baucar setiap pesanan. Kos penghantaran tidak dikira.','每单限用一张，运费不计入使用门槛。')]);
    return '<details class="ua-coupon-detail"><summary>'+esc(regCopy('Voucher details','Butiran baucar','优惠券详情'))+'</summary><dl>'+rows.map(function(row){return '<div><dt>'+esc(row[0])+'</dt><dd>'+esc(row[1])+'</dd></div>';}).join('')+'</dl></details>';
  }
  function renderAccountPage() {
    var root = $('#ekAccountRoot');
    if (!root) return;

    if (!S.member) {
      root.innerHTML =
        '<div class="ek-acct-gate">' +
          '<h1>' + esc(T('acctCenter')) + '</h1>' +
          '<p>' + esc(T('acctGateSub')) + '</p>' +
          '<button type="button" class="ek-site-modal__primary" id="ekPageLoginBtn" aria-haspopup="dialog">' + esc(T('signInBtn')) + '</button>' +
        '</div>';
      $('#ekPageLoginBtn', root).addEventListener('click', function () { openLogin(); });
      return;
    }

    var m = S.member;
    var regM = registry().filter(function (a) { return a.memberId === m.id; })[0];
    var upgraded=completedUpgrade(regM,m);
    var isConsumer = m.memberType === 'consumer';
    var myCoupons = sg?[]:(regM ? ensureMemberCoupons(regM) : ensureMemberCoupons(m));
    var availCoupons = myCoupons.filter(function (c) { return c.status === 'available' && !isCouponExpired(c); });
    var initials = (m.name || 'M').split(/\s+/).slice(0, 2).map(function (s) { return s.charAt(0).toUpperCase(); }).join('');
    var badge = isConsumer
      ? '<span class="ek-site-badge ek-site-badge--consumer">Customer</span>'
      : '<span class="ek-site-badge ek-site-badge--distributor">' + (upgraded ? esc(regCopy('Member · Upgrade complete','Ahli · Naik taraf selesai','会员 · 已升级')) : 'Distributor · '+esc(m.level || 'Silver')) + '</span>';
    function visibleTab(key){return key==='upgrade'?isConsumer&&!sg:key!=='coupons'||!sg;}
    if(!visibleTab(acctTab)||location.hash==='#network'){
      acctTab='overview';history.replaceState(history.state,'','#overview');
    }
    var myOrders = ['overview','orders'].includes(acctTab)?accountOrderHistory(m,regM):[];
    var titles={overview:regCopy('Account overview','Ringkasan akaun','账户总览'),orders:regCopy('My orders','Pesanan saya','我的订单'),profile:regCopy('Personal profile','Profil peribadi','个人资料'),addresses:T('tabAddresses'),security:regCopy('Account security','Keselamatan akaun','账户安全'),coupons:T('tabCoupons',{n:availCoupons.length}),upgrade:T('tabUpgrade')};
    var eyebrows={overview:'MY ACCOUNT',orders:'MY ORDERS',profile:'MY PROFILE',addresses:'ADDRESS BOOK',security:'ACCOUNT SECURITY',coupons:'MY WALLET',upgrade:'MEMBERSHIP'};
    function tabButton(key,cls){return '<button type="button" data-acct-tab="'+key+'" class="'+cls+(key===acctTab?' is-on':'')+'"'+(key===acctTab?' aria-current="page"':'')+'>'+esc(titles[key])+'</button>';}
    var idLine=regCopy(isConsumer?'Customer number':'Member number',isConsumer?'Nombor Customer':'Nombor ahli',isConsumer?'客户编号':'会员编号')+' · '+String(m.id);
    var identity='<div class="ua-identity"><span class="ua-avatar" aria-hidden="true">'+esc(initials)+'</span><div><div class="ua-name">'+esc(m.name)+' '+badge+'</div><small>'+esc(idLine)+'</small></div></div>';
    // This invitation is for an existing Customer. Never route it to direct Member enrolment.
    function upgradeCard(){
      var href=market.href(asset('shop/account/upgrade.html'));
      var t=function(en,bm,cn){return esc(regCopy(en,bm,cn));};
      var benefits=[
        ['<path d="M3 5h8l9 9-7 7-10-10z"/><circle cx="7.5" cy="8.5" r="1"/>',t('Member pricing','Harga ahli','会员价'),t('Pay the member price on eligible items.','Nikmati harga ahli untuk produk yang layak.','购买适用商品时，享受会员价。')],
        ['<path d="m4 7 8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4m-8 4v10M8 5l8 4"/>',t('Member-only products','Produk khas ahli','会员专属商品'),t('Browse the member-only selection in the eShop.','Terokai pilihan produk khas ahli di eShop.','进入会员商城，选购会员专属商品。')],
        ['<circle cx="16.5" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="16.5" cy="19" r="2.5"/><path d="m8 10.5 6.4-4M8 13.5l6.4 4"/>',t('Referral benefits','Manfaat rujukan','好友推荐权益'),t('Invite friends with your link and earn referral BV on their paid orders.','Jemput rakan melalui pautan anda dan kumpul BV rujukan daripada pesanan berbayar mereka.','通过专属链接邀请好友，按好友的已支付订单累计直推 BV。')]
      ];
      return '<section class="ek-acct-callout ua-up-invite" aria-labelledby="ekUpgradeCardTitle"><header class="ua-up-head">'+identity+'<div><p class="ua-up-eyebrow"><span aria-hidden="true"></span>'+t('A personal invitation','Jemputan khas','专属邀请函')+'</p><h3 id="ekUpgradeCardTitle">'+t('An invitation to ELKEN membership','Jemputan menjadi ahli ELKEN','诚邀您成为 ELKEN 会员')+'</h3><p class="ua-up-sub">'+t('Keep your customer number and order history when you upgrade.','Nombor pelanggan dan sejarah pesanan anda kekal selepas naik taraf.','升级后沿用您的客户编号，历史订单也会保留。')+'</p></div><img class="ua-up-art" alt="" aria-hidden="true" width="176" height="118" src="'+esc(asset('shop-assets/membership-invitation.svg'))+'"></header>'+
        '<ul class="ua-up-benefits">'+benefits.map(function(b){return '<li><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+b[0]+'</svg><div><strong>'+b[1]+'</strong><p>'+b[2]+'</p></div></li>';}).join('')+'</ul>'+
        '<footer class="ua-up-foot"><a class="ua-up-cta" id="ekGoUpgrade" href="'+esc(href)+'">'+esc(T('upgradeNow'))+'<svg aria-hidden="true" viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 9h11m-4.5-5L14.5 9l-5 5"/></svg></a><small>'+t('Membership starts after payment for at least 30 BV of enrolment products.','Keahlian aktif selepas bayaran bagi produk pendaftaran berjumlah sekurang-kurangnya 30 BV.','注册商品合计满 30 BV，支付成功后升级生效。')+'</small></footer></section>';
    }
    var tabHtml = '';
    if (acctTab === 'overview') {
      var callout = isConsumer&&!sg?upgradeCard():'';
      var quick=['profile','addresses','security'].map(function(k){return tabButton(k,'ua-quick');}).join('');
      var extras=sg?'':'<div class="ua-extras">'+tabButton('coupons','ua-quick')+(isConsumer?tabButton('upgrade','ua-quick'):'')+'<div class="ua-prp"><span>'+esc(T('rw_balance'))+' · <b data-prp-balance>'+prpPoints(regM||m).toLocaleString()+' PRP</b></span><button class="ua-link" type="button" data-prp-open>'+esc(T('rw_redeem'))+' ›</button></div></div>';
      tabHtml=(isConsumer&&!sg?callout:'<section class="ua-member-card">'+identity+'<span class="ua-card-imprint" aria-hidden="true">ELKEN</span></section>')+
        '<div class="ua-overview-grid"><section class="ua-panel"><div class="ua-section-head"><h2>'+esc(regCopy('Recent orders','Pesanan terkini','最近订单'))+'</h2><button type="button" class="ua-link" data-acct-tab="orders">'+esc(regCopy('All orders','Semua pesanan','全部订单'))+' ›</button></div>'+renderAccountOrders(myOrders.slice(0,2),!isConsumer,true)+'</section><section class="ua-panel"><h2>'+esc(regCopy('Account settings','Tetapan akaun','账户管理'))+'</h2>'+quick+'</section></div>'+extras;
    } else if (acctTab === 'orders') {
      tabHtml='<section class="ua-panel">'+accountOrderTools(myOrders)+'</section>';
    } else if (acctTab === 'coupons') {
      var filteredCoupons = myCoupons.filter(function (c) {
        if ((c.family==='prp'?'prp':'regular')!==couponFamily) return false;
        var st = couponState(c);
        if (couponFilter === 'all') return true;
        return st === couponFilter;
      });
      var filterTabs = [
        { id: 'all', label: T('couponFilterAll') },
        { id: 'available', label: T('couponFilterAvail') },
        { id: 'used', label: T('couponFilterUsed') },
        { id: 'expired', label: T('couponFilterExp') }
      ].map(function (f) {
        return '<button type="button" class="ek-coupon-filter' + (couponFilter === f.id ? ' is-on' : '') + '" aria-pressed="' + (couponFilter === f.id) + '" data-coupon-filter="' + esc(f.id) + '">' + esc(f.label) + '</button>';
      }).join('');
      var couponCards = filteredCoupons.length
        ? '<div class="ek-coupon-list">' + filteredCoupons.map(function (c) {
            var st = couponState(c);
            var valStr = c.type === 'percent' ? (c.value + '% OFF') : money(c.value);
            var subStr = (c.minSpend > 0 ? T('couponMinSpend', { min: money(c.minSpend) }) : T('couponNoMin')) +
              (c.type === 'percent' && c.maxDiscount ? (' · ' + T('couponMaxCap', { max: money(c.maxDiscount) })) : '');
            var stLabel = st === 'used' ? T('couponStatusUsed') : (st === 'expired' ? T('couponStatusExp') : T('couponStatusAvail'));
            return '<div class="ek-coupon-card family-' + couponFamily + ' is-' + esc(st) + '">' +
              '<div class="ek-coupon-val"><strong>' + esc(valStr) + '</strong><span>' + esc(subStr) + '</span></div>' +
              '<div class="ek-coupon-info">' +
                '<div class="ek-coupon-top"><b>' + esc(prpName(c)) + '</b><span class="ek-coupon-badge is-' + esc(st) + '">' + esc(stLabel) + '</span></div>' +
                '<div class="ek-coupon-meta"><span>' + esc(c.expiry?T('couponExpiry',{date:c.expiry}):regCopy('No expiry','Tiada tarikh luput','长期有效')) + '</span><span class="ek-coupon-code">' + esc(c.code) + '</span></div>' +
              '</div>' +
              '<div class="ek-coupon-actions">' + couponDetails(c,valStr,subStr) +
                (st === 'available'
                  ? '<button type="button" class="ek-site-btn-sm" data-coupon-use="' + esc(c.id) + '">' + esc(T('couponUseNow')) + '</button>'
                  : '') +
              '</div>' +
            '</div>';
          }).join('') + '</div>'
        : '<div class="ek-rw-empty">' + esc(T(couponFamily==='prp' && !myCoupons.some(function(c){return c.family==='prp';})?'rw_prpEmpty':'couponEmpty')) + '</div>';
      var families=['regular','prp'].map(function(k){var n=myCoupons.filter(function(c){return (c.family==='prp'?'prp':'regular')===k && couponState(c)==='available';}).length;return '<button type="button" data-family="'+k+'" aria-pressed="'+(k===couponFamily)+'"><span>'+esc(T('rw_'+k))+'</span><b>'+n+'</b></button>';}).join('');
      tabHtml = '<div class="ek-wallet"><div class="ek-wallet-head"><h2>' + esc(T('rw_wallet')) + '</h2><p>'+esc(T('rw_walletHint'))+'</p></div><div class="ek-wallet-types">'+families+'</div>' +
        (couponFamily==='prp'?'<div class="ek-wallet-prp"><span>'+esc(T('rw_balance'))+' · <b>'+prpPoints(regM||m).toLocaleString()+' PRP</b></span><button type="button" data-prp-open>'+esc(T('rw_redeem'))+' ›</button></div>':'')+
        '<div class="ua-wallet-filter-row"><div class="ek-coupon-filters">' + filterTabs + '</div></div>' +
        couponCards + '</div>';
    } else if (acctTab === 'profile') {
      var registered=(regM&&regM.country)||m.country||'';
      var countryNames={MALAYSIA:regCopy('Malaysia','Malaysia','马来西亚'),SINGAPORE:regCopy('Singapore','Singapura','新加坡')};
      tabHtml='<section class="ua-panel ua-profile">'+identity+'<h2>'+esc(regCopy('Basic details','Maklumat asas','基本资料'))+'</h2><div class="ek-acct-grid2">'+
        '<label>'+esc(T('fullName'))+'<input id="ekProfName" autocomplete="name" value="'+esc(m.name)+'"></label><div class="ua-static"><span>'+esc(regCopy('Registered country / region','Negara / wilayah pendaftaran','注册国家 / 地区'))+'</span><div id="ekProfCountry"><b>'+esc(countryNames[registered.toUpperCase()]||registered||'—')+'</b><small>'+esc(regCopy('Read only','Baca sahaja','不可修改'))+'</small></div></div></div>'+
        '<h2>'+esc(regCopy('Contact details','Maklumat hubungan','联系方式'))+'</h2><div class="ek-acct-grid2">'+renderPhoneField('ekProfPhone',T('mobilePhone'),m.phone||'')+'<label>'+esc(T('emailAddr'))+'<input id="ekProfEmail" type="email" autocomplete="email" value="'+esc(m.email||'')+'"></label></div>'+
        '<div class="ua-form-foot"><button type="button" class="ek-site-btn-sm" id="ekSaveProfile">'+esc(T('saveChanges'))+'</button></div></section>';
    } else if (acctTab === 'addresses') {
      tabHtml=addressCards(regM||m);
    } else if (acctTab === 'security') {
      tabHtml = '<h2>' + esc(T('changePwTitle')) + '</h2>' +
        '<p class="ek-acct-pw-hint">' + esc(T('changePwLead')) + '</p>' +
        '<div class="ek-acct-pw-form">' +
          '<label>' + esc(T('curPw')) + '<input id="ekCurPw" type="password" autocomplete="current-password" placeholder="' + esc(T('pwPh')) + '"></label>' +
          '<label>' + esc(T('newPw')) + '<input id="ekNewPw" type="password" autocomplete="new-password" placeholder="' + esc(T('pwMin')) + '"></label>' +
          '<label>' + esc(T('confirmPw')) + '<input id="ekConfirmPw" type="password" autocomplete="new-password" placeholder="' + esc(T('pwMin')) + '"></label>' +
          '<button type="button" class="ek-site-btn-sm" id="ekSavePwBtn">' + esc(T('changePwBtn')) + '</button>' +
        '</div>';
    } else if (acctTab === 'upgrade') {
      tabHtml = upgradeCard();
    }
    if (acctTab==='security') tabHtml='<section class="ua-security ua-panel">'+tabHtml+'</section>';
    var title=acctTab==='overview'?regCopy('My account','Akaun saya','个人中心'):titles[acctTab];
    root.dataset.view=acctTab;document.title=title+' · ELKEN';document.documentElement.lang=S.lang==='cn'?'zh-Hans':S.lang==='bm'?'ms':'en';
    var nav=accountTabs.filter(visibleTab).map(function(k){return tabButton(k,'ua-nav-item');}).join('');
    var back=acctTab==='overview'?'':'<button type="button" class="ua-back ua-link" data-acct-tab="overview">‹ '+esc(regCopy('Back to my account','Kembali ke akaun saya','返回个人中心'))+'</button>';
    root.innerHTML='<div class="ek-acct-shell ua-shell"><nav class="ek-acct-nav ua-nav" aria-label="'+esc(accountMenuTitle())+'"><p class="ua-kicker">MY ACCOUNT</p>'+nav+'</nav><div class="ua-content">'+back+'<header class="ua-page-title"><p class="ua-kicker">'+eyebrows[acctTab]+'</p><h1 id="ekAccountTitle" tabindex="-1">'+esc(title)+'</h1></header><div class="ek-acct-main ua-main">'+tabHtml+'</div></div></div>';
    $$('[data-acct-tab]',root).forEach(function(b){b.onclick=function(){changeAccountTab(b.dataset.acctTab);};});
    bindAccountOrderTools(root,myOrders,!isConsumer,function bindActions(scope){
    $$('[data-order-detail]', scope).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ordNo = btn.getAttribute('data-order-detail');
        var ord = myOrders.find(function(o){return o.orderNo===ordNo;});
        if (!ord) return;
        var state=orderState(ord),invoiceAllowed=!ord.sample&&state==='done';
        var showOrdBv = !isConsumer && !ord.purchasedAsConsumer && !['pending','cancelled'].includes(state);
        var dt = ord.createdAt ? new Date(ord.createdAt).toLocaleString() : 'Today';
        var itemList = resolveOrderItems(ord);

        var itemsHtml = '<div class="ek-od-items">' + itemList.map(function (it) {
          var qty = it.qty || 1;
          var unit = it.unitPrice || 0;
          var lineTotal = unit * qty;
          var pObj = prod(it.id) || {};
          var imgPath = it.image || pObj.image || '';
          var lineBv = showOrdBv && (it.pv || pObj.pv) ? (' · +' + ((it.pv || pObj.pv || 0) * qty) + ' BV') : '';
          return '<div class="ek-od-item">' +
            '<div class="ek-od-item__img">' + (imgPath ? '<img src="' + esc(asset(imgPath)) + '" alt="">' : ICON.bag) + '</div>' +
            '<div class="ek-od-item__info">' +
              '<div class="ek-od-item__name">' + esc(it.name) + '</div>' +
              '<div class="ek-od-item__sub">' + money(unit) + ' × ' + qty + esc(lineBv) + (pObj.category ? ' · ' + esc(pObj.category) : '') + '</div>' +
            '</div>' +
            '<div class="ek-od-item__total">' + money(lineTotal) + '</div>' +
          '</div>';
        }).join('') + '</div>';

        var shipVal = money(ord.shippingFee||0);
        var subVal = ord.subtotal != null ? money(ord.subtotal) : money(ord.totalPaid);
        var recName = ord.recipName || m.name || '';
        var recPhone = ord.sample?'':ord.recipPhone || m.phone || '';
        var recAddr = ord.addr || (ord.deliveryMethod === 'home_delivery' ? (m.address || '') : (ord.deliveryLabel || ''));

        var w = modalShell(T('orderDetailTitle') + ' · ' + ord.orderNo,
          '<div class="ek-od-meta">' +
            '<div class="ek-od-meta-item">' + esc(T('orderNo')) + '<b>' + esc(ord.orderNo) + '</b></div>' +
            '<div class="ek-od-meta-item">' + esc(T('orderDate')) + '<b>' + esc(dt) + '</b></div>' +
            '<div class="ek-od-meta-item">' + esc(T('orderStatus')) + '<b><span class="ua-state ua-state-'+orderState(ord)+'">' + esc(stateName(orderState(ord))) + '</span></b></div>' +
            '<div class="ek-od-meta-item">' + esc(T('paymentMethod')) + '<b>' + esc(ord.paymentLabel || '—') + '</b></div>' +
            '<div class="ek-od-meta-item">' + esc(T('delivery')) + '<b>' + esc(ord.deliveryLabel || ord.deliveryMethod) + '</b></div>' +
            '<div class="ek-od-meta-item">' + esc(T('recipient')) + '<b>' + esc(recName + (recPhone ? ' · ' + recPhone : '')) + '</b></div>' +
            (recAddr ? '<div class="ek-od-meta-item" style="grid-column:1/-1">' + esc(T('deliveryAddr')) + '<b>' + esc(recAddr) + '</b></div>' : '') +
          '</div>' +
          '<div class="ek-site-sec-title" style="margin-top:0">' + esc(T('orderItems')) + ' (' + itemList.length + ')</div>' +
          itemsHtml +
          '<div class="ek-site-sec-title">' + esc(T('secSummary')) + '</div>' +
          '<div class="ek-site-co__row"><span>' + esc(T('subtotal')) + '</span><b>' + subVal + '</b></div>' +
          (ord.couponDiscount > 0 ? '<div class="ek-site-co__row"><span>' + esc(T('couponDiscount')) + (ord.couponCode ? ' (' + esc(ord.couponCode) + ')' : '') + '</span><b style="color:#047857">-' + money(ord.couponDiscount) + '</b></div>' : '') +
          '<div class="ek-site-co__row"><span>' + esc(T('shipFee')) + '</span><span>' + shipVal + '</span></div>' +
          (showOrdBv ? '<div class="ek-site-co__row"><span>' + esc(T('bvCredited')) + '</span><b>+' + (ord.totalPv || 0).toLocaleString() + ' BV</b></div>' : '') +
          (ord.orderAmount!=null&&['pending','cancelled'].includes(state)?'<div class="ek-site-co__row"><span>'+esc(state==='pending'?T('totalPayable'):regCopy('Order total','Jumlah pesanan','订单金额'))+'</span><b>'+money(ord.orderAmount)+'</b></div>':'')+
          '<div class="ek-site-co__row"><span>' + esc(T('totalPaid')) + '</span><b>' + money(ord.totalPaid) + '</b></div>' +
          '<div class="ek-site-sst-note">' + esc(ord.sample?regCopy('Demo order. No payment or points recorded.','Pesanan demo. Tiada bayaran atau mata direkodkan.','示例订单，不产生实际扣款或积分。'):T('sstNote')) + '</div>' +
          '<div class="ek-od-actions">' +
            (invoiceAllowed?'<button type="button" class="ek-site-btn-sm ek-site-btn-sm--ghost" id="ekOrdInvoiceBtn">' + esc(T('downloadInvoice')) + '</button>':'') +
            '<button type="button" class="ek-site-modal__primary" id="ekOrdDetailClose">' + esc(T('done')) + '</button>' +
          '</div>',
          true);
        if(invoiceAllowed)$('#ekOrdInvoiceBtn', w).addEventListener('click', function () {
          downloadOrderInvoice(ord, m, isConsumer);
          toast(T('invoiceDownloaded', { no: ord.orderNo }));
        });
        $('#ekOrdDetailClose', w).addEventListener('click', function () { closeModal(w); });
      });
    });
    $$('[data-order-invoice]', scope).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ordNo = btn.getAttribute('data-order-invoice');
        var ord = myOrders.find(function(o){return o.orderNo===ordNo;});
        if (!ord||ord.sample||orderState(ord)!=='done') return;
        downloadOrderInvoice(ord, m, isConsumer);
        toast(T('invoiceDownloaded', { no: ord.orderNo }));
      });
    });
    });
    if ($('#ekClaimCouponBtn', root)) {
      $('#ekClaimCouponBtn', root).addEventListener('click', function () {
        var inp = $('#ekCouponCodeInput', root);
        var code = (inp ? inp.value : '').trim().toUpperCase();
        if (!code) { toast(T('couponErrEmpty')); return; }
        var tpl = PROMO_CODES[code];
        if (!tpl) { toast(T('couponErrInvalid')); return; }
        var list = registry();
        var dup = false;
        list.forEach(function (acc) {
          if (acc.memberId !== m.id) return;
          var cs = ensureMemberCoupons(acc);
          if (cs.some(function (c) { return (c.code || '').toUpperCase() === code; })) {
            dup = true;
            return;
          }
          cs.unshift({
            id: 'CPN-' + code + '-' + Date.now(),
            code: tpl.code,
            title: tpl.title,
            type: tpl.type,
            value: tpl.value,
            maxDiscount: tpl.maxDiscount,
            minSpend: tpl.minSpend,
            expiry: tpl.expiry,
            status: 'available'
          });
          S.member.coupons = cs;
        });
        if (dup) { toast(T('couponErrDup')); return; }
        save(REG_KEY, list);
        saveMemberProfile();
        couponFilter = 'available';
        renderAccountPage();
        toast(T('couponClaimed', { code: code }));
      });
    }
    $$('[data-prp-open]',root).forEach(function(b){b.onclick=openPrpExchange;});
    $$('[data-family]',root).forEach(function(b){b.onclick=function(){couponFamily=b.dataset.family;couponFilter='all';renderAccountPage();$('[data-family="'+couponFamily+'"]',root).focus();};});
    $$('[data-coupon-filter]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        couponFilter = b.getAttribute('data-coupon-filter');
        renderAccountPage();$('.ek-coupon-filter.is-on',root).focus({preventScroll:true});
      });
    });
    $$('[data-coupon-use]', root).forEach(function (b) {
      b.addEventListener('click',function(){
        var c=availCoupons.find(function(x){return x.id===b.dataset.couponUse;});
        if(!c||couponState(c)!=='available'){renderAccountPage();return;}
        try{sessionStorage.setItem('ek_wallet_choice',JSON.stringify({member:m.id,market:market.code,id:c.id}));}catch(e){}
        openCatalog();
      });
    });
    if ($('#ekSaveProfile', root)) {
      $('#ekSaveProfile', root).addEventListener('click', function () {
        var name = ($('#ekProfName', root).value || '').trim();
        var phoneChk = readPhoneField(root,'ekProfPhone');
        var email = ($('#ekProfEmail', root).value || '').trim().toLowerCase();
        if (!name) { toast(T('errName')); return; }
        if (!phoneChk.valid) { toast(T('errPhone')); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast(T('errEmail')); return; }
        var list=registry(),record=list.find(function(a){return a.memberId===m.id;});
        if (!record) {toast(T('rw_failed'));return;}
        if(list.some(function(a){return a.memberId!==m.id && (normPhone(a.phone)===phoneChk.phone || String(a.email||'').toLowerCase()===email);})) {toast(regText('duplicate'));return;}
        // Only the three editable profile fields are persisted. Registration country and addresses remain untouched.
        var fields={name:name,phone:phoneChk.phone,email:email};Object.assign(record,fields);
        try {localStorage.setItem(REG_KEY,JSON.stringify(list));} catch(e){toast(T('rw_failed'));return;}
        Object.assign(S.member,fields);
        saveMemberProfile(); updateMemberUI(); renderAccountPage(); toast(T('profileSaved'));
      });
    }
    $$('[data-address-slot]',root).forEach(function(btn){btn.addEventListener('click',function(){openAddressModal(btn.dataset.addressSlot);});});
    if ($('#ekSavePwBtn', root)) {
      var pwSubmit=$('#ekSavePwBtn',root),pwInputs=['ekCurPw','ekNewPw','ekConfirmPw'].map(function(id){return $('#'+id,root);}),pwFeedback=document.createElement('p');
      pwFeedback.id='uaPwFeedback';pwFeedback.setAttribute('role','status');pwSubmit.before(pwFeedback);pwInputs[2].setAttribute('aria-describedby',pwFeedback.id);
      function refreshPw(){var differs=!!pwInputs[2].value&&pwInputs[1].value!==pwInputs[2].value;pwInputs[2].setAttribute('aria-invalid',String(differs));pwFeedback.textContent=differs?T('errPwMismatch'):'';pwSubmit.disabled=!pwInputs[0].value||pwInputs[1].value.length<6||pwInputs[1].value!==pwInputs[2].value;}
      pwInputs.forEach(function(el){el.addEventListener('input',refreshPw);});refreshPw();
      pwSubmit.addEventListener('click', async function () {
        var curPw = $('#ekCurPw', root).value || '';
        var newPw = $('#ekNewPw', root).value || '';
        var confirmPw = $('#ekConfirmPw', root).value || '';
        if (!curPw) { toast(T('errEnterPw')); return; }
        var list = registry();
        var acc = list.filter(function (a) { return a.memberId === m.id; })[0];
        try{if (!acc || !(await matchesLocalPassword(acc,curPw))) { toast(T('errCurPwWrong')); return; }} catch(e){toast(T('rw_failed'));return;}
        if (newPw.length < 6) { toast(T('errPwLen')); return; }
        if (newPw === curPw) { toast(T('errPwSame')); return; }
        if (newPw !== confirmPw) { toast(T('errPwMismatch')); return; }
        try {await storeLocalPassword(acc,newPw);var fresh=registry(),current=fresh.find(function(a){return a.memberId===m.id;});if(!current)return;current.passwordCheck=acc.passwordCheck;delete current.password;localStorage.setItem(REG_KEY,JSON.stringify(fresh));} catch(e){toast(T('rw_failed'));return;}
        $('#ekCurPw', root).value = '';
        $('#ekNewPw', root).value = '';
        $('#ekConfirmPw', root).value = '';
        refreshPw();toast(T('pwChanged'));
      });
    }
  }

  // Prototype only: keep the application in this tab, not in the URL or on OnePlan.
  var upgradeDraftKey = 'ek_demo_upgrade_application';
  var onePlanProductsUrl = asset('enrolment/process/select-products/');
  function renderUpgradePage() {
    var root = $('#ekUpgradeRoot');
    if (!root) return;
    $('#ekUpgradeBack').textContent='← '+regCopy('My Account','Akaun Saya','我的账户');
    $('#ekUpgradeTitle').textContent=T('tabUpgrade');
    document.title=T('tabUpgrade')+' · Elken Shop';
    document.documentElement.lang=S.lang==='cn'?'zh-Hans':S.lang==='bm'?'ms':'en';
    if(sg){root.innerHTML='<p>'+esc(regCopy('Membership upgrade is not configured for the Singapore demo. No application will be submitted.','Naik taraf belum tersedia dalam demo Singapura.','新加坡演示尚未配置会员升级，不提交申请。'))+'</p>';return;}
    var owner=S.member && S.member.id;
    function current() {
      var session=load('ek_site_member',null);
      return owner && session && session.id===owner && session.memberType==='consumer' && registry().find(function(a){return a.memberId===owner && a.memberType==='consumer';});
    }
    var account=current();
    if (!account) {
      var session=readCurrentMembership(),record=session&&registry().find(function(a){return a.memberId===session.id;});
      if(completedUpgrade(record,session)){
        try{sessionStorage.removeItem(upgradeDraftKey);}catch(e){}
        root.innerHTML='<p role="status">'+esc(regCopy('Upgrade complete. Your Member ID is unchanged.','Naik taraf selesai. ID ahli anda tidak berubah.','升级成功，会员编号沿用原 Customer 号。'))+' <strong>'+esc(session.id)+'</strong></p><a class="ek-site-btn-sm" href="'+esc(shopAccountHref())+'">'+esc(regCopy('Return to My Account','Kembali ke akaun saya','返回账户中心'))+'</a>';
        return;
      }
      root.textContent=regCopy('Sign in to your Customer account to apply for membership.','Log masuk ke akaun Customer anda untuk memohon keahlian.','请先登录需要升级的 Customer 账号。');
      return;
    }
    var draft=null;
    try { draft=JSON.parse(sessionStorage.getItem(upgradeDraftKey)); } catch(e){}
    var fields=Object.assign({},S.member,account,draft && draft.consumerNo===owner ? draft.profile : {});
    var consumerLabel=regCopy('Customer No.','No. Customer','Customer 号');
    root.innerHTML='<p class="consumer-no">'+esc(consumerLabel)+' · <strong id="ekUpgradeConsumerNo">'+esc(owner)+'</strong></p>'+
      '<p>'+esc(regCopy('Local demo · Review your details, then choose registration products. Use fictional information only. Nothing is sent to OnePlan.','Demo tempatan · Semak maklumat sebelum memilih produk. Gunakan data rekaan sahaja. Tiada data dihantar ke OnePlan.','本地演示 · 核对资料后即可选择注册商品。请仅使用虚构资料，信息不会发送至 OnePlan。'))+'</p>'+
      membershipFields(fields,'')+'<p id="ekUpgradeHandoffStatus" role="alert" tabindex="-1"></p>';
    var button=$('#ekAcctUpdGo',root),status=$('#ekUpgradeHandoffStatus',root),busy=false;
    function feedback(text){status.textContent=text;status.focus();}
    bindMembershipFields(root,async function(profile){
      if(busy || !button.isConnected) return;
      if(!current()){renderUpgradePage();return;}
      if(registry().some(function(a){return a.memberId!==owner && (normPhone(a.phone)===normPhone(profile.phone)||String(a.email||'').toLowerCase()===profile.email);})) {feedback(regText('duplicate'));return;}
      busy=true;button.disabled=true;status.textContent='';
      try {
        // Only the validated form (including the optional file name) travels. No file contents, credentials or account object.
        var payload=JSON.stringify({version:1,consumerNo:owner,profile:profile});
        var tab=window.open('about:blank','_blank');
        if(!tab){feedback(regCopy('Allow pop-ups for this site and submit again.','Benarkan pop timbul dan cuba lagi.','浏览器拦截了新标签页。请允许此站点打开弹窗后重新提交。'));return;}
        // Hand over only to our blank same-origin tab; never place applicant data in the URL or window.name.
        try {
          tab.opener=null;
          tab.sessionStorage.setItem(upgradeDraftKey,payload);
          sessionStorage.setItem(upgradeDraftKey,payload);
          tab.location.replace(market.href(onePlanProductsUrl));
          status.textContent=regCopy('Product selection opened in a new tab.','Pilihan produk dibuka dalam tab baharu.','选品页已在新标签页打开。');
        } catch(err){tab.close();throw err;}
      } catch(e) {
        feedback(regCopy('Cannot open the local demo. Allow tab storage and try again.','Demo tempatan tidak dapat dibuka. Benarkan storan tab dan cuba lagi.','未能打开本地演示。请允许浏览器使用会话存储后重试。'));
      } finally {busy=false;button.disabled=false;}
    });
  }

  function membershipFields(m, sponsorBlock) {
        var opCountries = OP_COUNTRIES.map(function (c) {
          var sel = (m.nationality || m.country || 'Malaysia').toLowerCase() === c.name.toLowerCase();
          return '<option value="' + esc(c.name) + '"' + (sel ? ' selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('');
        var opAddrCountries = OP_COUNTRIES.map(function (c) {
          var sel = (m.country || 'Malaysia').toLowerCase() === c.name.toLowerCase();
          return '<option value="' + esc(c.name) + '"' + (sel ? ' selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('');
        function retainCountry(options, value){return value && !OP_COUNTRIES.some(function(c){return c.name.toLowerCase()===value.toLowerCase();}) ? options+'<option selected>'+esc(value)+'</option>' : options;}
        opCountries=retainCountry(opCountries,m.nationality||m.country);
        opAddrCountries=retainCountry(opAddrCountries,m.country);
        var uStates = '<option value=""></option>' + (m.state && !MY_STATES.some(function(st){return st.name===m.state;}) ? '<option selected>'+esc(m.state)+'</option>' : '') + MY_STATES.map(function (st) {
          return '<option value="' + esc(st.name) + '"' + ((m.state || '') === st.name ? ' selected' : '') + '>' + esc(st.name) + '</option>';
        }).join('');
        var gVal = m.gender === 'Male' ? 'Male' : 'Female';
        var prefContactVal = m.preferredContact === 'Phone' ? 'Phone' : 'Email';
        var prefLangVal = m.preferredLanguage || 'English';
        return sponsorBlock +
          '<div class="ek-op-tabs" style="margin-top:14px">' +
            '<button type="button" class="ek-op-tab is-on" data-op-tab="personal">Personal Details</button>' +
            '<button type="button" class="ek-op-tab" data-op-tab="contact">Contact Details</button>' +
          '</div>' +
          '<div id="ekOpPanelPersonal">' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Nationality<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><select id="ekUpgNat">' + opCountries + '</select></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">ID/Passport No.<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><div class="ek-op-id-split">' +
              '<select id="ekUpgIdType"><option value="ID"' + ((m.idType || 'ID') === 'ID' ? ' selected' : '') + '>ID</option><option value="Passport"' + (m.idType === 'Passport' ? ' selected' : '') + '>Passport</option></select>' +
              '<input id="ekUpgIdNo" value="' + esc(m.idNumber || '') + '" placeholder="e.g. 900101-14-5566">' +
            '</div></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Name as per ID/Passport<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><input id="ekUpgName" value="' + esc(m.name) + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Translated Name</div><div class="ek-op-ctrl"><input id="ekUpgTransName" value="' + esc(m.translatedName || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Gender<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><div class="ek-op-radios">' +
              '<label class="ek-op-radio"><input type="radio" name="ekUpgGender" value="Female"' + (gVal === 'Female' ? ' checked' : '') + '><span>Female</span></label>' +
              '<label class="ek-op-radio"><input type="radio" name="ekUpgGender" value="Male"' + (gVal === 'Male' ? ' checked' : '') + '><span>Male</span></label>' +
            '</div></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Upload ID/Passport</div><div class="ek-op-ctrl"><div class="ek-op-browse">' +
              '<button type="button" class="ek-op-browse-btn" id="ekUpgBrowseBtn">Browse</button>' +
              '<span class="ek-op-info" title="Upload NRIC / Passport image or PDF (optional)">i</span>' +
              '<span class="ek-op-file-name" id="ekUpgFileName">' + esc(m.idFileName || '') + '</span>' +
              '<input type="file" id="ekUpgIdFile" accept="image/*,.pdf" style="display:none">' +
            '</div></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">TIN No. Malaysia</div><div class="ek-op-ctrl"><input id="ekUpgTin" value="' + esc(m.tinNo || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Date of Birth<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><input id="ekUpgDob" type="date" value="' + esc(m.dob || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Preferred Language<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><select id="ekUpgLang">' +
              '<option value="English"' + (prefLangVal === 'English' ? ' selected' : '') + '>English</option>' +
              '<option value="Bahasa Malaysia"' + (prefLangVal === 'Bahasa Malaysia' ? ' selected' : '') + '>Bahasa Malaysia</option>' +
              '<option value="Chinese"' + (prefLangVal === 'Chinese' ? ' selected' : '') + '>Chinese</option>' +
            '</select></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Marital Status</div><div class="ek-op-ctrl"><select id="ekUpgMarital">' +
              '<option value=""></option>' +
              '<option value="Single"' + (m.maritalStatus === 'Single' ? ' selected' : '') + '>Single</option>' +
              '<option value="Married"' + (m.maritalStatus === 'Married' ? ' selected' : '') + '>Married</option>' +
              '<option value="Divorced"' + (m.maritalStatus === 'Divorced' ? ' selected' : '') + '>Divorced</option>' +
              '<option value="Widowed"' + (m.maritalStatus === 'Widowed' ? ' selected' : '') + '>Widowed</option>' +
            '</select></div></div>' +
          '</div>' +
          '<div id="ekOpPanelContact" style="display:none">' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Preferred Contact</div><div class="ek-op-ctrl"><div class="ek-op-radios">' +
              '<label class="ek-op-radio"><input type="radio" name="ekUpgPrefContact" value="Email"' + (prefContactVal === 'Email' ? ' checked' : '') + '><span>Email</span></label>' +
              '<label class="ek-op-radio"><input type="radio" name="ekUpgPrefContact" value="Phone"' + (prefContactVal === 'Phone' ? ' checked' : '') + '><span>Phone</span></label>' +
            '</div></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">My Email<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><input id="ekUpgEmail" type="email" value="' + esc(m.email || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Mobile Number<span class="ek-op-req">*</span></div><div class="ek-op-ctrl">' + renderOpPhone('ekUpgMobile', m.phone || '') + '</div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Home Phone</div><div class="ek-op-ctrl">' + renderOpPhone('ekUpgHome', m.homePhone || '') + '</div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Office Phone</div><div class="ek-op-ctrl">' + renderOpPhone('ekUpgOffice', m.officePhone || '') + '</div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Address 1<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><input id="ekUpgAddr1" value="' + esc(m.addrLine1 || m.address || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Address 2</div><div class="ek-op-ctrl"><input id="ekUpgAddr2" value="' + esc(m.addrLine2 || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Address 3</div><div class="ek-op-ctrl"><input id="ekUpgAddr3" value="' + esc(m.addrLine3 || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Address 4</div><div class="ek-op-ctrl"><input id="ekUpgAddr4" value="' + esc(m.addrLine4 || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Postcode<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><input id="ekUpgPostcode" maxlength="5" inputmode="numeric" value="' + esc(m.postcode || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">State<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><select id="ekUpgState">' + uStates + '</select></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">City<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><input id="ekUpgCity" value="' + esc(m.city || '') + '"></div></div>' +
            '<div class="ek-op-row"><div class="ek-op-lbl">Country<span class="ek-op-req">*</span></div><div class="ek-op-ctrl"><select id="ekUpgCountry">' + opAddrCountries + '</select></div></div>' +
          '</div>' +
          '<div class="ek-site-cooling-box" style="margin-top:16px">' +
            '<label class="ek-site-check"><input type="checkbox" id="ekAcctUpdCooling"><span>' + T('coolingAgree') + '</span></label>' +
          '</div>' +
          '<div class="ek-site-legal-box">' +
            '<label class="ek-site-check"><input type="checkbox" id="ekAcctUpdPdpa"><span>' + T('pdpaAgree') + '</span></label>' +
          '</div>' +
          '<button type="button" class="ek-site-btn-sm" id="ekAcctUpdGo">' + esc(T('submitUpgrade')) + '</button>';
  }

  function bindMembershipFields(root, onValid) {
    var registration=root.closest('#ekRegisterRoot');
    bindPdpaLinks(root);
    $$('.ek-op-row',root).forEach(function(row){var label=$('.ek-op-lbl',row);if(!label)return;var key=label.textContent.replace(/\*$/,'').trim(),map=window.elkenRegistrationCopy,translated=registration&&map&&map[S.lang].fields[key];if(translated)label.firstChild.nodeValue=translated;var text=translated||key;$$('input:not([type=radio]),select',row).forEach(function(ctrl){if(!ctrl.getAttribute('aria-label'))ctrl.setAttribute('aria-label',text);if($('.ek-op-req',row))ctrl.setAttribute('aria-required','true');});});
    if(registration){$$('[data-op-tab]',root).forEach(function(b){b.textContent=window.elkenRegistrationCopy[S.lang][b.dataset.opTab];});}
    function switchOpTab(tabName) {
      $$('[data-op-tab]', root).forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-op-tab') === tabName);b.setAttribute('aria-pressed',String(b.getAttribute('data-op-tab')===tabName));
      });
      var pEl = $('#ekOpPanelPersonal', root);
      var cEl = $('#ekOpPanelContact', root);
      if (pEl) pEl.style.display = tabName === 'personal' ? '' : 'none';
      if (cEl) cEl.style.display = tabName === 'contact' ? '' : 'none';
      root.dispatchEvent(new Event('ek:membership-tab'));
    }
    $$('[data-op-tab]', root).forEach(function (b) {
      b.addEventListener('click', function () { switchOpTab(b.getAttribute('data-op-tab')); });
    });
    bindOpPhone(root, 'ekUpgMobile');
    bindOpPhone(root, 'ekUpgHome');
    bindOpPhone(root, 'ekUpgOffice');
    if ($('#ekUpgBrowseBtn', root) && $('#ekUpgIdFile', root)) {
      $('#ekUpgBrowseBtn', root).addEventListener('click', function () { $('#ekUpgIdFile', root).click(); });
      $('#ekUpgIdFile', root).addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if ($('#ekUpgFileName', root)) $('#ekUpgFileName', root).textContent = f ? f.name : '';
      });
    }
    if ($('#ekAcctUpdGo', root)) {
      $('#ekAcctUpdGo', root).addEventListener('click', function () {
        var nat = $('#ekUpgNat', root).value;
        var idType = $('#ekUpgIdType', root).value;
        var idNo = ($('#ekUpgIdNo', root).value || '').trim();
        var name = ($('#ekUpgName', root).value || '').trim();
        var transName = ($('#ekUpgTransName', root).value || '').trim();
        var gRadio = $('input[name="ekUpgGender"]:checked', root);
        var gender = gRadio ? gRadio.value : '';
        var idFileName = ($('#ekUpgFileName', root) && $('#ekUpgFileName', root).textContent) || '';
        var tinNo = ($('#ekUpgTin', root).value || '').trim();
        var dob = ($('#ekUpgDob', root).value || '').trim();
        var prefLang = $('#ekUpgLang', root).value;
        var marital = $('#ekUpgMarital', root).value;

        var pcRadio = $('input[name="ekUpgPrefContact"]:checked', root);
        var prefContact = pcRadio ? pcRadio.value : 'Email';
        var email = ($('#ekUpgEmail', root).value || '').trim().toLowerCase();
        var mobileChk = readOpPhone(root, 'ekUpgMobile');
        var homeChk = readOpPhone(root, 'ekUpgHome');
        var officeChk = readOpPhone(root, 'ekUpgOffice');
        var addr1 = ($('#ekUpgAddr1', root).value || '').trim();
        var addr2 = ($('#ekUpgAddr2', root).value || '').trim();
        var addr3 = ($('#ekUpgAddr3', root).value || '').trim();
        var addr4 = ($('#ekUpgAddr4', root).value || '').trim();
        var postcode = ($('#ekUpgPostcode', root).value || '').trim();
        var state = $('#ekUpgState', root).value;
        var city = ($('#ekUpgCity', root).value || '').trim();
        var country = $('#ekUpgCountry', root).value;

        function failTab(tabName, sel, msg) {
          switchOpTab(tabName);
          var el = sel ? $(sel, root) : null;
          if(registration){registrationError(registration,el,msg);return;}
          if (el && el.focus) el.focus();
          toast(msg);
        }

        if (!nat) { failTab('personal', '#ekUpgNat', 'Please select Nationality'); return; }
        if (!idType) { failTab('personal', '#ekUpgIdType', 'Please select ID/Passport Type'); return; }
        if (!idNo) { failTab('personal', '#ekUpgIdNo', T('errIdNo')); return; }
        if (!name) { failTab('personal', '#ekUpgName', T('errName')); return; }
        if (!gender) { failTab('personal', null, 'Please select Gender'); return; }
        if (!dob) { failTab('personal', '#ekUpgDob', T('errDob')); return; }
        var bDate = new Date(dob);
        var today = new Date();
        var age = today.getFullYear() - bDate.getFullYear();
        var mDiff = today.getMonth() - bDate.getMonth();
        if (mDiff < 0 || (mDiff === 0 && today.getDate() < bDate.getDate())) age--;
        if (isNaN(age) || age < 18) { failTab('personal', '#ekUpgDob', T('errAge18')); return; }
        if (!prefLang) { failTab('personal', '#ekUpgLang', 'Please select Preferred Language'); return; }

        if(registration && $('#ekOpPanelPersonal',root).style.display!=='none'){switchOpTab('contact');$('#regError',registration).textContent='';$('[data-op-tab="contact"]',root).focus();return;}
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { failTab('contact', '#ekUpgEmail', T('errEmail')); return; }
        if (mobileChk.empty || !mobileChk.valid) { failTab('contact', '#ekUpgMobile', T('errPhone')); return; }
        if (!homeChk.empty && !homeChk.valid) { failTab('contact', '#ekUpgHome', T('errPhone')); return; }
        if (!officeChk.empty && !officeChk.valid) { failTab('contact', '#ekUpgOffice', T('errPhone')); return; }
        if (!addr1) { failTab('contact', '#ekUpgAddr1', T('errAddrLine1')); return; }
        if (/p\.?\s*o\.?\s*box/i.test([addr1, addr2, addr3, addr4].join(' '))) { failTab('contact', '#ekUpgAddr1', T('errPoBox')); return; }
        if (country === 'Malaysia' && !/^\d{5}$/.test(postcode)) { failTab('contact', '#ekUpgPostcode', T('errPostcode')); return; }
        if (!postcode) { failTab('contact', '#ekUpgPostcode', T('errPostcode')); return; }
        if (!state) { failTab('contact', '#ekUpgState', 'Please select State'); return; }
        if (!city) { failTab('contact', '#ekUpgCity', T('errCity')); return; }
        if (!country) { failTab('contact', '#ekUpgCountry', 'Please select Country'); return; }
        if (!$('#ekAcctUpdCooling', root).checked) { failTab('contact','#ekAcctUpdCooling',T('errCooling')); return; }
        if (!$('#ekAcctUpdPdpa', root).checked) { failTab('contact','#ekAcctUpdPdpa',T('errPdpa')); return; }

        onValid({name:name, nationality:nat, idType:idType, idNumber:idNo, translatedName:transName, gender:gender,
          idFileName:idFileName, tinNo:tinNo, dob:dob, preferredLanguage:prefLang, maritalStatus:marital,
          preferredContact:prefContact, email:email, phone:mobileChk.phone, homePhone:homeChk.phone, officePhone:officeChk.phone,
          addrLine1:addr1, addrLine2:addr2, addrLine3:addr3, addrLine4:addr4, postcode:postcode, state:state, city:city, country:country,
          address:[addr1,addr2,addr3,addr4,postcode+' '+city,state,country].filter(Boolean).join(', ')});
      });
    }
  }

  // Both halves of the local preview share one origin. Different live origins require server-backed SSO.
  function syncPeerState(){
    var next=readCurrentMembership(), items=readStoreCart(next), lang=load('ek_site_lang','en');
    if(!Array.isArray(items))items=[]; if(!['en','cn','bm'].includes(lang))lang='en';
    var memberChanged=JSON.stringify(next)!==JSON.stringify(S.member), cartChanged=JSON.stringify(items)!==JSON.stringify(S.cart), langChanged=lang!==S.lang;
    if(!memberChanged&&!cartChanged&&!langChanged)return;
    var identityChanged=(next&&next.id)!==(S.member&&S.member.id), roleChanged=(next&&next.memberType)!==(S.member&&S.member.memberType);
    S.member=next; S.cart=items; S.lang=lang;
    if((cartChanged||langChanged) && $('.ek-join-offer'))closeModal($('.ek-join-offer')); // Re-evaluate eligibility on the next checkout attempt.
    if(identityChanged || roleChanged){
      if(next)clearCheckoutReferral();
      // Discard forms/closures scoped to the previous visitor before accepting another action.
      $$('.ek-site-modal').forEach(closeModal);
      if($('#ekCheckoutRoot')||$('#ekRegisterRoot')){location.reload();return;}
      if(identityChanged)acctTab='overview';
    }
    var select=$('.ek-site-lang__select');if(select&&langChanged){select.value=lang;select.setAttribute('aria-label',headerLanguageLabel(lang));}
    updateBadges();if(memberChanged||langChanged)updateMemberUI();
    if(drawer&&drawer.classList.contains('is-open'))renderDrawerBody();
    if($('#ekUpgradeRoot')&&(memberChanged||langChanged))renderUpgradePage();
    if($('#ekAccountRoot')&&(memberChanged||langChanged))renderAccountPage();
    if(memberChanged)notifyIdentity();
  }
  var siteReady=false;
  // ---- init on DOM ready ----
  function init() {
    if(siteReady)return; siteReady=true;
    if(location.hash==='#shop'&&!$('#ekStoreRoot')){replacePage(storeHref()+location.search);return;}
    normalizeCustomerNumbers();
    S.member=readCurrentMembership();
    restoreCommerce();
    injectHeaderCart();
    updateBadges();
    updateMemberUI();
    bindShopNav();
    bootStore();
    if($('#directMember') && typeof window.startDirectEnrolment==='function'){
      window.startDirectEnrolment({language:function(){return S.lang;},sg:sg,esc:esc,url:function(p){return market.href(asset(p));},
        countries:OP_COUNTRIES.map(function(c){return c.name;}),stops:STOCKISTS.map(function(s){return {id:s.id,name:s.name};}),
        phone:renderPhoneField,readPhone:readPhoneField,fillPhone:fillPhoneField,ref:checkoutReferral(),sponsor:renderSponsorWidget,bindSponsor:bindSponsorWidget,readSponsor:readMemberSponsor,duplicate:function(p,e){return checkDuplicate(p,e).exists;},
        signed:function(){return !!load('ek_site_member',null);},receipt:function(){var m=readCurrentMembership(),a=m&&registry().find(function(x){return x.memberId===m.id;});return a&&a.registrationOrder&&a.registrationOrder.kind==='direct-enrolment'?a.registrationOrder:null;},
        prepare:async function(pw){var record={};await storeLocalPassword(record,pw);return record.passwordCheck;},
        finish:function(profile,check,delivery,method,discount){
          if(sg||load('ek_site_member',null)||!check||checkDuplicate(profile.phone,profile.email).exists||!window.ElkenPaymentMethods.label(method))throw Error('account');
          var list=registry(),id=genMemberId('distributor');while(list.some(function(a){return a.memberId===id;}))id=genMemberId('distributor');
          var now=new Date().toISOString(),off=discount===10?10:0;
          var order={kind:'direct-enrolment',orderNo:'REG-'+id,memberId:id,beneficiaryId:id,recipName:profile.name,recipPhone:profile.phone,addr:delivery.address,deliveryMethod:delivery.mode,deliveryLabel:delivery.label,paymentMethod:method,paymentLabel:window.ElkenPaymentMethods.label(method),market:'MY',currency:'MYR',paymentMode:'simulation',subtotal:5749,shippingFee:0,taxAmount:0,roundingAdjustment:0,couponCode:off?'DEMO10':'',couponDiscount:off,totalPaid:5749-off,totalPv:260,status:'paid',paidAt:now,createdAt:now,purchasedAsConsumer:false,items:[{id:'REG-N300-A',name:'BIO PURE N300 WATER PURIFIER',optionLabel:'A',qty:1,unitPrice:5749,pv:260,image:'wp-content/uploads/2026/11/elken-bio-pure-n-series-range-n300.png'}]};
          var acc=Object.assign({},profile,{memberId:id,memberType:'distributor',level:'Dealer',country:'MALAYSIA',pv:260,passwordCheck:check,registrationOrder:order,addressBook:{}});
          // RegistrationOrder is part of the account's single write and appears in ordersList(). Do not store the ID/passport number.
          list.push(acc);localStorage.setItem(REG_KEY,JSON.stringify(list));signIn(acc);return order;
        }});
    }
    renderUpgradePage();
    renderAccountPage();
    if ($('#ekAccountRoot')) window.addEventListener('hashchange',function(){var key=accountTabFromUrl();if(key!==acctTab||location.hash==='#network'){acctTab=key;renderAccountPage();window.scrollTo(0,0);}});
    bootCheckout();
    if (!$('#ekAccountRoot') && !$('#ekCheckoutRoot') && location.hash === '#cart') openDrawer();
    showRegistrationFlash();
    window.addEventListener('storage',function(e){
      if(e.key===null || (memberShopEligible(S.member)&&e.key===sampleCartKey(S.member)) || [REG_KEY,'ek_site_member',cartKey,'ek_site_lang'].includes(e.key))syncPeerState();
      if(e.key===ORD_KEY&&['orders','overview'].includes(acctTab)&&S.member&&$('#ekAccountRoot'))renderAccountPage();
    });
    window.addEventListener('focus',syncPeerState);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)syncPeerState();});
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      if ($('#ekUpgradeRoot')) { renderUpgradePage(); }
      if ($('#ekCheckoutRoot') || ($('#ekRegisterRoot') && load('ek_site_member',null))) { location.reload(); return; }
      syncPeerState();
      if ((drawer && drawer.classList.contains('is-open')) || location.hash === '#cart') openDrawer();
    });
    setTimeout(bindShopNav, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
