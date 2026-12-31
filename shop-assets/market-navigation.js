/* Local storefront market views. MY uses the existing site; SG is a deliberately independent demo edition. */
(function(){'use strict';
  var m=window.ElkenMarket;if(!m||document.documentElement.dataset.elkenCountry)return;
  document.documentElement.dataset.elkenCountry=m.code;
  var d=document,root=new URL(m.root),path=location.pathname.slice(root.pathname.length).replace(/(?:^|\/)index\.html$/,'').replace(/^\/|\/$/g,''),shop=/^(shop|checkout|registration-shop|enrolment)(?:\/|$)/.test(path);
  var css=d.createElement('link');css.rel='stylesheet';css.href=new URL('shop-assets/market-navigation.css?v=left-badge-library-1',root).href;d.head.append(css);
  function lang(){try{return JSON.parse(localStorage.getItem('ek_site_lang'))||'en';}catch(e){return 'en';}}
  function t(en,ms,zh){var l=lang();return l==='cn'?zh:l==='bm'?ms:en;}
  function node(tag,cls,text){var e=d.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
  function page(relative){return m.href(new URL(relative,root).href);}
  function a(title,rel,cls,blank){var x=node('a',cls,title);x.href=page(rel);if(blank){x.target='_blank';x.rel='noopener noreferrer';}return x;}
  function selector(){var box=node('label','ek-country-choice');box.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>';var s=node('select');s.setAttribute('aria-label',t('Country / market','Negara / pasaran','选择国家或市场'));[['MY',t('Malaysia','Malaysia','马来西亚')],['SG',t('Singapore','Singapura','新加坡')]].forEach(function(v){var op=node('option','',v[1]);op.value=v[0];s.append(op);});s.value=m.code;s.addEventListener('change',function(){m.switchTo(s.value);});box.append(s);return box;}
  // Demo annotation: identify the rendered surface, not the country or a query-string role.
  function showPageSide(){
    var host=d.querySelector('#ekn .ekn-util__group--left')||d.querySelector('.ek-market-utility');if(!host)return;
    var kind=!shop?'wp':path==='enrolment/member.html'?'enrol':/^(?:enrolment|registration-shop)(?:\/|$)/.test(path)||path==='shop/account/upgrade.html'?'upgrade':d.documentElement.dataset.ekStoreSurface;
    if(!['wp','member','retail','upgrade','enrol'].includes(kind))return;
    var badge=host.querySelector('.ek-side-badge');if(badge&&badge.dataset.side===kind)return;
    if(!badge){badge=node('span','ek-side-badge');badge.lang='zh-CN';host.prepend(badge);}
    var labels={wp:'WP 官网侧',member:'H5会员商城侧',retail:'游客/ Customer商城侧',upgrade:'会员升级流程',enrol:'H5会员商城侧 · 会员注册'};
    badge.dataset.side=kind;badge.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+(kind==='wp'?'<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 9h18M6 7h.2M8.5 7h.2M6.5 16l3-3 2 2 3.5-4 3.5 5"/>':kind==='upgrade'?'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 16V8m-4 4 4-4 4 4"/>':'<path d="M5 8h14l1.2 12H3.8L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>')+'</svg>';badge.append(node('span','',labels[kind]));
  }
  d.addEventListener('elken:surface-changed',showPageSide);
  function nav(){var group=d.querySelector('#ekn .ekn-util__group--right'),fallback=d.querySelector('.ek-market-utility');if(group){if(fallback)fallback.remove();if(!group.querySelector('.ek-country-choice'))group.append(selector());}else if(!fallback&&!d.querySelector('#ekn-mount')&&d.querySelector('header')){var n=node('nav','ek-market-utility');n.setAttribute('aria-label','Company & market');[['About Elken','about-us/'],['Contact Us','contact-us/'],['Blog','blog/category/all/']].forEach(function(v){n.append(a(v[0],v[1],'',shop));});n.append(selector());d.body.prepend(n);}
    showPageSide();
    d.querySelectorAll('button[aria-label="Country: Malaysia"],button[data-mini="ekn-dmini-country"]').forEach(function(b){(b.closest('.ekn-util__item')||b).hidden=true;});
  }
  // The library is a public shop route. Retarget cached WP menus and newly inserted links too.
  var mount=d.querySelector('#ekn-mount[data-shop-url]');
  var wp=mount?new URL(mount.dataset.wpRoot||'./',d.baseURI):root;
  var store=mount?new URL(mount.dataset.shopUrl,wp):new URL('shop/',root);
  var library=new URL('e-library/',store), legacyLibrary=new URL('e-library/',wp);
  function matchesLibrary(url,base){
    return url.origin===base.origin && url.pathname.replace(/\/(?:index\.html)?$/,'')===base.pathname.slice(0,-1);
  }
  function stamp(x){
    if(!x.matches||!x.matches('a[href],area[href]')||x.hasAttribute('download'))return;
    var raw=x.getAttribute('href');if(!raw||raw[0]==='#')return;
    var target=raw;
    if(raw.indexOf('e-library')!==-1){
      var u;try{u=new URL(raw,d.baseURI);}catch(e){return;}
      if(matchesLibrary(u,legacyLibrary)||matchesLibrary(u,library)){
        var dest=new URL(library.href), menu=x.closest('#ekn,.ekn-drawer');
        // Only public browsing context crosses sites. A navigation link never grants a role.
        var locale=menu?lang():u.searchParams.get('lang')||lang();
        dest.searchParams.set('country',m.code);
        if(['en','bm','cn'].includes(locale))dest.searchParams.set('lang',locale);
        if(u.origin===dest.origin&&u.searchParams.has('ref'))dest.searchParams.set('ref',u.searchParams.get('ref'));
        if(u.hash.startsWith('#category/'))dest.hash=u.hash;
        target=dest.href;
        x.setAttribute('data-ek-store-link','');x.removeAttribute('target');
      }
    }
    var next=m.href(target);if(next!==raw)x.setAttribute('href',next);
  }
  function refreshLibraryLinks(){d.querySelectorAll('#ekn a[href*="e-library"],.ekn-drawer a[href*="e-library"]').forEach(stamp);}
  function walk(n){if(n.nodeType!==1)return;stamp(n);n.querySelectorAll('a[href],area[href]').forEach(stamp);}
  function tile(p){var link=a('',p.path,'ek-market-tile');var im=node('img');im.src=new URL(p.image,root).href;im.alt='';im.loading='lazy';link.append(im,node('span','',p.name));return link;}
  // Singapore WP editorial content. Only a matching local SKU may produce a store link.
  // Keep this selection separate from SHOP_DATA so editorial-only features never enter the shop.
  function singaporeEdition(view,rows){
    var uploads='wp-content/uploads/2026/', journal='blog/category/all/', more=t('Discover more','Ketahui lanjut','了解更多');
    function img(file,alt,eager){var i=node('img');i.src=new URL(uploads+file,root).href;i.alt=alt||'';i.loading=eager?'eager':'lazy';i.decoding='async';return i;}
    var wellness=t('Health & Wellness','Kesihatan & Kesejahteraan','健康与营养'), care=t('Daily care','Penjagaan harian','日常护理');
    var picks=[
      ['P1028','Elken Spirulina','health-wellness/spirulina/','11/elken-spirulina-hero-std.webp',wellness,t('Get to know the blue-green ingredient behind Elken Spirulina.','Kenali ramuan biru-hijau di sebalik Elken Spirulina.','从蓝绿藻说起，认识 Elken 螺旋藻。')],
      ['P1013','OX White Toothpaste','elysyle/ox-white-toothpaste/','11/elken-ox-white-toothpaste-hero-std.webp',care,t('A familiar start and finish to your day at the bathroom sink.','Teman rutin memberus gigi pada pagi dan malam.','从清晨到睡前，给每天的刷牙时光留一点清新。')],
      ['P1024','Calmag','health-wellness/calmag/','11/elken-calmag-hero-std.webp',wellness,t('Meet the chewable calcium tablet in the Elken collection.','Kenali tablet kalsium kunyah dalam koleksi Elken.','了解 Elken 系列中的 Calmag 钙咀嚼片。')],
      [null,'Cyanor Spiru','health-wellness/cyanor-spiru/','11/elken-cyanor-spiru-hero-std.webp',wellness,t('Another chapter in the Elken spirulina collection.','Satu lagi kisah dalam koleksi spirulina Elken.','从另一款系列产品，继续探索 Elken 的螺旋藻故事。')]
    ];
    // WP publishes by editorial range. The shop's categoryKey is not a WP menu slug
    // (e.g. OX is sold under ELYSYLE in the feed but lives under FMCG on the website).
    var ranges={
      'health-wellness':[wellness,t('Browse the spirulina collection, chewable tablets and other everyday formats.','Terokai koleksi spirulina, tablet kunyah dan pilihan harian yang lain.','从螺旋藻系列到咀嚼片，按产品形态浏览日常营养精选。')],
      fmcg:[t('Everyday Essentials · FMCG','Keperluan Harian · FMCG','日常用品 · FMCG'),t('From the breakfast table to the bathroom shelf: drinks, oral care and household essentials.','Daripada meja sarapan hingga ke bilik mandi: minuman, penjagaan mulut dan keperluan rumah.','从早餐桌到浴室置物架，探索饮品、口腔护理与家居用品。')],
      beauty:['ELYSYLE',t('Explore the skincare collections, beauty tools and personal style ranges.','Terokai koleksi penjagaan kulit, alat kecantikan dan gaya peribadi.','浏览肌肤护理系列、美容工具和日常穿搭。')],
      genqi:['GenQi',t('A closer look at the devices and massage cream in the GenQi range.','Kenali peranti dan krim urut dalam rangkaian GenQi.','通过产品图鉴认识 GenQi 系列的设备与按摩霜。')],
      'hydromi-family':['Hydromi',t('Discover the NH500 and NH101 water systems.','Kenali sistem air NH500 dan NH101.','认识 Hydromi NH500 与 NH101 净水系列。')],
      'home-appliances':[t('Home Appliances','Peralatan Rumah','家用电器'),t('Explore the Bio Pure home water collection.','Terokai koleksi sistem air rumah Bio Pure.','浏览 Bio Pure 家庭净水系列。')]
    };
    var catalogue=picks.slice(), photoRows=window.ElkenWPProductMedia||[];
    var entry=(id,category,slug,en,ms,cn)=>{var row=photoRows.find(function(x){return x.id===id;});if(!row)return;
      catalogue.push([id,row.name,category+'/'+slug+'/',row.image.replace(/^wp-content\/uploads\/2026\//,''),ranges[category][0],t(en,ms,cn),row.path.replace(/index\.html$/,'')]);};
    entry('P1016','fmcg','elcafe','Coffee, cereal and snack selections for the breakfast table.','Pilihan kopi, bijirin dan snek untuk sarapan.','早餐桌上的咖啡、谷物和点心系列。');
    entry('P1017','fmcg','elysyle-body-basics','Body wash for the shower shelf.','Pencuci badan untuk rutin mandian.','浴室里的日常沐浴系列。');
    entry('P1005','fmcg','pu-erh-tea','A traditional Pu-erh tea cake for your tea shelf.','Teh Pu-erh dalam bentuk kepingan tradisional.','以传统茶饼形态呈现的普洱茶。');
    entry('P1018','fmcg','smartkleen','Laundry and dish care for the home.','Penjagaan pakaian dan perkakas dapur.','日常衣物洗涤与餐具清洁用品。');
    entry('P1019','fmcg','tricho-pro','A collection for daily hair care.','Koleksi penjagaan rambut harian.','日常头发护理系列。');
    entry('P1009','fmcg','elysyle-feminine-hygiene-wash','A wash in the daily personal-care collection.','Pencuci dalam koleksi penjagaan diri.','日常个人清洁护理产品。');
    entry('P1010','fmcg','intimo-pro','Personal hygiene essentials for your daily routine.','Keperluan kebersihan diri harian.','日常个人卫生用品。');
    entry('P1021','genqi','bes-massage-device','A handheld massage device from the GenQi collection.','Peranti urut genggam daripada koleksi GenQi.','GenQi 系列的手持按摩设备。');
    entry('P1020','genqi','ginseng-essence-massage-cream','A ginseng massage cream in the GenQi range.','Krim urut ginseng dalam rangkaian GenQi.','GenQi 产品系列中的人参按摩霜。');
    entry('P1022','genqi','genqi-hydrogen-inhaler','Meet the GenQi hydrogen device.','Kenali peranti hidrogen GenQi.','认识 GenQi 系列的氢气设备。');
    entry('P1038','hydromi-family','hydromi-nh500-nh101','A look at the NH500 and NH101 reverse-osmosis water systems.','Kenali sistem air osmosis songsang NH500 dan NH101.','认识 NH500 与 NH101 反渗透净水系统。');
    entry('P1002','home-appliances','bio-pure-n-series','A reverse-osmosis water purifier for the home.','Penulen air osmosis songsang untuk rumah.','适合家庭使用的反渗透净水设备。');
    catalogue.push([null,'Elysyle HATSU','beauty/elysyle-hatsu/','11/elken-elysyle-hatsu-hero-std.webp','ELYSYLE',t('A closer look at the HATSU skincare collection.','Kenali koleksi penjagaan kulit HATSU.','从日常护肤开始，认识 HATSU 系列。')],[null,'Elysyle Specialist','beauty/elysyle-specialist/','12/specialist-pack-clarifying-mask.webp','ELYSYLE',t('Discover the clarifying mask in the Specialist collection.','Kenali topeng wajah daripada koleksi Specialist.','认识 Specialist 系列中的清洁面膜。')]);
    // Remaining named WP product pages share a title and pack shot with the brand library;
    // reuse descriptive editorial metadata, never Malaysian prices, BV or stock.
    var beautyIds=['P1006','P1012','P1008','P1004','P1011','P1014','P1007','P1003','P1015'];
    photoRows.forEach(function(row){if(catalogue.some(function(x){return x[0]===row.id;})||row.id==='P1025')return;var slug=row.path.split('/')[1],c=beautyIds.includes(row.id)?'beauty':row.path.startsWith('health-wellness/')||row.id==='P1001'?'health-wellness':null;if(!c)return;if(row.id==='P1001')slug='arosa-essential-oil-blend-massage-cream';entry(row.id,c,slug,row.name+' — explore the '+ranges[c][0]+' collection.','Kenali '+row.name+' dalam koleksi '+ranges[c][0]+'.','通过新加坡产品图鉴认识 '+row.name+'。');});
    var rangeKey=path==='elysyle'?'beauty':path,range=ranges[rangeKey];
    function canonical(x){return x[0]==='P1013'?'fmcg/ox-oral-care/':x[2];}
    var articles=[
      ['daily-wellness-habits','06/spirulina-family-wellness-lifestyle-scaled.webp',t('Everyday living','Kehidupan harian','日常生活'),t('Small habits for busy mornings','Tabiat kecil untuk pagi yang sibuk','忙碌早晨里的小习惯'),t('Make room for breakfast, a drink of water and a moment to sit down.','Sediakan masa untuk sarapan, segelas air dan seketika untuk berehat.','给早餐、一杯水和片刻休息留一点时间。'),t('Start the night before: set out a cup and decide what to have for breakfast. In the morning there is one less decision to make before you leave home.','Sediakan cawan dan tentukan sarapan pada malam sebelumnya. Kurang satu perkara yang perlu difikirkan sebelum keluar rumah.','前一晚把杯子摆好，想好早餐吃什么。这样出门前就少了一件需要临时决定的小事。'),t('Choose one habit that fits the time you actually have. On a busy day that might simply mean sitting down to enjoy the first few bites of breakfast.','Pilih satu tabiat yang sesuai dengan masa yang ada. Pada hari yang sibuk, duduk sebentar untuk menikmati sarapan pun memadai.','从时间允许的一件小事开始。赶时间的日子里，坐下来慢慢吃前几口早餐，也是一种可以保留的习惯。')],
      ['what-is-spirulina','10/hw-range-spirulina.webp',wellness,t('What is spirulina?','Apakah spirulina?','什么是螺旋藻？'),t('A first look at the ingredient and the forms you may see on the shelf.','Kenali ramuan ini dan bentuk produk yang biasa ditemui.','认识这种原料，以及货架上常见的产品形态。'),t('Spirulina is often called blue-green algae. On the shelf you may see the name on a powder or a tablet; the word on the front identifies the ingredient, not the serving size.','Spirulina sering dipanggil alga biru-hijau. Nama pada bungkusan serbuk atau tablet merujuk kepada ramuan, bukan saiz hidangan.','螺旋藻常被称为蓝绿藻。无论是粉剂还是片剂，包装正面的名称指的是原料，而不是每份的用量。'),t('When comparing two packs, start with their ingredient lists and serving information. Check the directions on the pack you have rather than assuming all formats are alike.','Apabila membandingkan dua pek, semak senarai ramuan, saiz hidangan dan arahan pada pek masing-masing.','比较两款产品时，可先看配料表和每份用量。不同形态不一定相同，以手中产品的标签说明为准。')],
      ['guide-to-spirulina-nutrition-facts','11/a-guide-to-spirulina-nutrition-facts-featured.webp',wellness,t('Reading a spirulina nutrition label','Membaca label pemakanan spirulina','怎样读螺旋藻的营养标签'),t('Three places to look before comparing two nutrition panels.','Tiga perkara untuk disemak sebelum membandingkan panel pemakanan.','比较两张营养成分表前，先看这三处。'),t('Find the serving size first. One label may list values per serving while another lists them per 100 grams. Match the units before comparing individual entries.','Cari saiz hidangan dahulu. Satu label mungkin menyatakan nilai setiap hidangan dan satu lagi setiap 100 gram. Samakan unit sebelum membandingkan.','先找每份用量。一张标签可能按每份列出数值，另一张则按每 100 克列出；比较具体项目之前，先确认单位一致。'),t('Next, read the ingredient list and storage directions. Keep the original pack handy so that the information stays with the product.','Kemudian baca senarai ramuan dan arahan penyimpanan. Simpan pek asal supaya maklumat sentiasa bersama produk.','接着查看配料表和储存说明。保留原包装，日后需要核对时就能找到对应的信息。')]
    ];
    function articlePath(x){return 'blog/all/'+x[0]+'/';}
    var home=!path||path==='homepage-original-version',about=path==='about-us',listing=path==='blog'||path==='blog/category/all',story=articles.find(function(x){return articlePath(x)===path+'/';}),pick=catalogue.find(function(x){return [x[2],canonical(x),x[6]].includes(path+'/');});
    if(!home&&!about&&!listing&&!story&&!pick&&!range)return false;
    view.className='ek-sg-edition';var homeTitle=t('Elken Singapore','Elken Singapura','Elken 新加坡');
    document.title=(home?homeTitle:story?story[3]:pick?pick[1]:listing?t('Journal','Jurnal','生活专栏'):t('About Elken','Tentang Elken','关于 Elken'))+' · '+(home?'Elken':homeTitle);
    function button(label,fn,cls){var b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
    function inner(){return node('div','sg-wrap');}
    function shopLink(p){var sku=p[0]&&rows.find(function(row){return row.id===p[0];});return sku?a(t('View in shop','Lihat di kedai','前往商城')+' ↗','shop/product.html?sku='+encodeURIComponent(sku.id),'sg-text-link',true):null;}
    function banners(){var hero=node('section','sg-banners'), dots=node('div','sg-dots');hero.setAttribute('aria-label',t('Featured banners','Sepanduk pilihan','精选轮播'));hero.append(node('h1','screen-reader-text',homeTitle));
      var banners=[[picks[0],'11/elken-home-hero-06-spirulina.webp','11/elken-home-hero-06-spirulina-mobile.webp'],[picks[3],'12/elken-home-hero-02-cyanor-spiru-v3.webp','11/elken-home-hero-02-cyanor-spiru-mobile.webp']];var idx=0,slides=[],buttons=[];
      function select(i){idx=(i+banners.length)%banners.length;slides.forEach(function(sl,j){sl.hidden=j!==idx;buttons[j].setAttribute('aria-current',String(j===idx));});}
      banners.forEach(function(item,j){var sl=a('',item[0][2],'sg-slide'),pic=node('picture'),src=node('source');src.media='(max-width:767px)';src.srcset=new URL(uploads+item[2],root).href;var im=img(item[1],item[0][1],j===0);if(j===0)im.fetchPriority='high';pic.append(src,im);sl.append(pic);hero.append(sl);slides.push(sl);var dot=button('',function(){select(j);},'sg-dot');dot.setAttribute('aria-label',item[0][1]);buttons.push(dot);dots.append(dot);});
      [[-1,'‹',t('Previous banner','Sepanduk sebelumnya','上一张横幅')],[1,'›',t('Next banner','Sepanduk seterusnya','下一张横幅')]].forEach(function(v){var b=button(v[1],function(){select(idx+v[0]);},'sg-arrow '+(v[0]<0?'sg-prev':'sg-next'));b.setAttribute('aria-label',v[2]);hero.append(b);});var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches,playing=!reduced,timer=0;
      var play=button('',function(){playing=!playing;updatePlayback();},'sg-play');
      function stop(){clearTimeout(timer);}
      function schedule(){stop();if(playing&&!d.hidden&&!hero.matches(':hover')&&!hero.contains(d.activeElement))timer=setTimeout(function(){if(!hero.isConnected)return;select(idx+1);schedule();},6500);}
      function updatePlayback(){play.textContent=playing?'Ⅱ':'▶';play.setAttribute('aria-label',playing?t('Pause banners','Jeda sepanduk','暂停轮播'):t('Play banners','Mainkan sepanduk','播放轮播'));schedule();}
      hero.addEventListener('mouseenter',stop);hero.addEventListener('mouseleave',schedule);hero.addEventListener('focusin',stop);hero.addEventListener('focusout',function(){setTimeout(schedule,0);});
      var vis=function(){if(!hero.isConnected){d.removeEventListener('visibilitychange',vis);stop();return;}schedule();};d.addEventListener('visibilitychange',vis);hero.append(dots);dots.append(play);select(0);updatePlayback();return hero;}
    function featured(sectionKey){
      var group=sectionKey&&ranges[sectionKey], records=group?catalogue.filter(function(p){return canonical(p).split('/')[0]===sectionKey;}):picks;
      var sec=node('section','sg-band sg-featured'),wrap=inner(),head=node('div','sg-head'),text=node('div');
      text.append(node('p','sg-eyebrow',t('Singapore selection','Pilihan Singapura','新加坡精选')),node(group?'h1':'h2','',group?group[0]:t('Featured Products','Produk Pilihan','精选产品')),node('p','',group?group[1]:t('Explore everyday favourites for your bathroom shelf and kitchen counter.','Terokai pilihan harian untuk bilik mandi dan dapur anda.','从浴室置物架到厨房台面，发现适合日常生活的精选产品。')));
      head.append(text,a(t('Visit the shop','Lawati kedai','逛新加坡商城'),'shop/','sg-btn'));wrap.append(head);
      var grid=node('div','sg-grid sg-products');records.forEach(function(p){var href=canonical(p),card=node('article','sg-card'),imageLink=a('',href,'sg-pack');imageLink.append(img(p[3],p[1]));var body=node('div','sg-card-body'),h=node('h3');h.append(a(p[1],href));body.append(node('small','',p[4]),h,node('p','',p[5]));var actions=node('div','sg-links');actions.append(a(more+' →',href,'sg-text-link'));var buy=shopLink(p);if(buy)actions.append(buy);body.append(actions);card.append(imageLink,body);grid.append(card);});wrap.append(grid);sec.append(wrap);return sec;
    }
    function brand(full){var section=node('section','sg-brand'),wrap=inner(),copy=node('div','sg-brand-copy');copy.append(node('p','sg-eyebrow','ELKEN  /  '+t('Singapore','Singapura','新加坡')),node(full?'h1':'h2','',t('Elken isn’t just about products','Elken bukan sekadar produk','Elken，不只是产品')),node('p','',t('It’s about people. A shared breakfast, a cup set out for someone else, a little time together before the day begins. These are the moments behind our Singapore selection.','Elken juga tentang insan: sarapan bersama, secawan minuman untuk seseorang dan masa bersama sebelum hari bermula. Inilah inspirasi pilihan Singapura kami.','也是关于人的故事。一起吃的早餐、为家人摆好的杯子、出门前聊上几句的片刻，都是新加坡精选想呈现的日常。')),a(full?t('Read our journal','Baca jurnal kami','阅读生活专栏'):t('About Elken','Tentang Elken','关于 Elken'),full?journal:'about-us/','sg-btn'));wrap.append(img('12/spirulina-family-kitchen-lifestyle.webp',t('Family in the kitchen','Keluarga di dapur','家人的厨房时光'),full),copy);section.append(wrap);return section;}
    function journalBlock(full){var sec=node('section','sg-band sg-journal'),wrap=inner();wrap.append(node('p','sg-eyebrow',t('Singapore journal','Jurnal Singapura','新加坡生活专栏')),node(full?'h1':'h2','',t('Insights for a Better You','Inspirasi untuk Anda','让日常更美好的灵感')),node('p','',t('Simple tips and stories for everyday living.','Petua dan kisah ringkas untuk kehidupan harian.','从日常习惯到读懂标签，这里有轻松易读的生活小指南。')));var grid=node('div','sg-grid sg-articles');articles.forEach(function(x){var card=node('article','sg-card'),link=a('',articlePath(x),'sg-article-link');link.append(img(x[1],''),node('small','',x[2]),node('h3','',x[3]),node('p','',x[4]),node('span','sg-text-link',t('Read story','Baca kisah','阅读全文')+' →'));card.append(link);grid.append(card);});wrap.append(grid);sec.append(wrap);return sec;}
    if(home)view.append(banners(),featured(),brand(false),journalBlock(false));
    else if(range){view.append(featured(rangeKey));document.title=range[0]+' · '+homeTitle;}
    else if(about)view.append(brand(true),journalBlock(false));
    else if(listing)view.append(journalBlock(true));
    else if(story){var article=node('article','sg-reading');article.append(a('← '+t('Singapore journal','Jurnal Singapura','新加坡生活专栏'),journal,'sg-text-link'),node('p','sg-eyebrow',story[2]),node('h1','',story[3]),node('p','sg-intro',story[4]),img(story[1],'',true),node('p','',story[5]),node('p','',story[6]));view.append(article);}
    else{var sec=node('section','sg-detail'),wrap=inner(),copy=node('div');copy.append(a('← '+homeTitle,'','sg-text-link'),node('p','sg-eyebrow',pick[4]),node('h1','',pick[1]),node('p','sg-intro',pick[5]));var buy=shopLink(pick);if(buy){buy.className='sg-btn';copy.append(buy);}else copy.append(a(t('Explore the journal','Terokai jurnal','浏览生活专栏'),journal,'sg-btn'));wrap.append(img(pick[3],pick[1],true),copy);sec.append(wrap);view.append(sec,journalBlock(false));}
    return true;
  }
  function renderWP(){if(!m.sg||shop||/^(?:account(?:\/|$)|registration\.html$)/.test(path))return;
    var old=d.querySelector('main#content,.elementor-location-archive,.elementor-location-single');if(!old)return;
    // Retain the underlying widget nodes so their initialization callbacks do not fail; keep the MY edition out of view and keyboard navigation.
    old.classList.add('ek-market-replaced');old.hidden=true;old.inert=true;old.setAttribute('aria-hidden','true');var previous=d.getElementById('ek-market-content');if(previous)previous.remove();
    var view=node('main','ek-market-body');view.id='ek-market-content';view.tabIndex=-1;old.before(view);var skip=d.querySelector('.skip-link');if(skip)skip.href='#ek-market-content';
    var rows=window.SHOP_DATA.products;if(singaporeEdition(view,rows))return;
    var product=rows.find(function(p){return p.path.replace(/\/index\.html$/,'')===path;}),home=!path,about=path==='about-us',contact=path==='contact-us',blog=path==='blog'||path==='blog/category/all',category=rows.some(function(p){return p.categoryKey===path;}),subtitle=t('Singapore demo edition','Edisi demo Singapura','新加坡演示版');
    var title=home?t('Discover Elken Singapore','Terokai Elken Singapura','探索 Elken 新加坡'):product?product.name:about?t('About Elken Singapore','Tentang Elken Singapura','关于 Elken 新加坡'):contact?t('Contact · Singapore','Hubungi · Singapura','联系新加坡市场'):blog?t('Singapore journal','Jurnal Singapura','新加坡专栏'):category?rows.find(function(p){return p.categoryKey===path;}).category:t('Not published in Singapore','Belum diterbitkan di Singapura','新加坡暂未发布此内容');
    var lead=home?t('Start with three everyday essentials in the Singapore showcase. Explore each product story, then open the local shop to see its SGD demo price.','Terokai tiga pilihan harian dan lihat harga contoh SGD di kedai Singapura.','从三款日常精选开始，先了解商品，再到新加坡商城查看 SGD 演示价格。'):product?t('Featured in the Singapore everyday selection. See the Singapore shop for the demo price for your account type.','Pilihan harian Singapura. Lihat harga contoh mengikut jenis akaun anda.','本品属于新加坡日常精选。进入新加坡商城可查看当前身份对应的演示价格。'):about?t('This edition connects Singapore product guides with a dedicated local catalogue. Explore the selection below.','Edisi ini menghubungkan panduan produk Singapura dengan katalog tempatannya.','本演示将新加坡产品介绍连接到独立的当地目录，可从下方精选商品开始浏览。'):contact?t('Local contact details have not been supplied for this demo. Malaysia contact numbers and offices do not apply here.','Maklumat hubungan tempatan belum disediakan untuk demo ini.','尚未配置当地联系方式，因此不展示马来西亚的门店或电话号码。'):blog?t('Editor’s selection: three product guides for the Singapore demo.','Pilihan editor: tiga panduan produk untuk demo Singapura.','本期选读：三篇新加坡演示商品导览。'):category?t('Product guides published for this demo market.','Panduan produk pasaran demo ini.','本演示市场已发布的产品导览。'):t('There is no Singapore edition of this page. Browse local highlights or go to the Singapore shop.','Tiada edisi Singapura untuk halaman ini. Terokai katalog tempatan.','此页没有新加坡版本。可浏览当地精选内容或前往新加坡商城。');
    var guides={P1028:t('Start with the Elken Spirulina guide in our Singapore wellness collection. Open the shop to compare the local demo price for your account.','Mulakan dengan panduan Elken Spirulina dalam koleksi kesejahteraan Singapura. Lihat harga contoh mengikut akaun anda di kedai.','在新加坡健康精选中，从 Elken Spirulina 的产品导览开始。进入商城即可查看当前身份对应的本地演示价格。'),P1024:t('Calmag is the chewable-tablet selection in this Singapore edit. Find it alongside Spirulina in the local wellness catalogue.','Calmag ialah pilihan tablet kunyah dalam edisi Singapura. Cari bersama Spirulina dalam katalog kesejahteraan.','Calmag 是新加坡演示目录中的咀嚼片，与 Spirulina 同属健康精选；可在当地商城比较两款商品。'),P1013:t('Explore OX White Toothpaste in our Singapore daily-care selection. The shop card brings the account price and its local availability together.','Terokai OX White Toothpaste dalam pilihan penjagaan harian Singapura. Kad produk memaparkan harga mengikut akaun.','OX White Toothpaste 属于新加坡日常护理精选。到商城商品卡可查看本市场的演示售价与上架状态。')};if(product&&guides[product.id])lead=guides[product.id];
    var hero=node('section','ek-market-hero');hero.append(node('span','ek-market-kicker','ELKEN  /  SINGAPORE  ·  '+subtitle),node('h1','',title),node('p','',lead));
    if(product)hero.append(a(t('View in Singapore shop','Lihat di kedai Singapura','前往新加坡商城查看商品')+' ↗','shop/product.html?sku='+encodeURIComponent(product.id),'ek-market-cta',true));else hero.append(a(t('Singapore shop','Kedai Singapura','新加坡商城')+' →','shop/','ek-market-cta'));
    if(!home)hero.append(a(t('Singapore home','Laman utama Singapura','新加坡首页'),'','ek-market-cta'));view.append(hero);
    if(home||about||blog||category){view.append(node('h2','',t('Singapore selection','Pilihan Singapura','新加坡精选')));var grid=node('div','ek-market-cards');rows.filter(function(p){return !category||p.categoryKey===path;}).forEach(function(p){grid.append(tile(p));});view.append(grid);}document.title=title+' · Elken';
  }
  function foot(){if(!m.sg)return;var f=d.querySelector('footer.elementor-location-footer,footer[data-store-footer]');if(!f||f.dataset.sgFooter)return;f.classList.add('ek-market-replaced');f.hidden=true;f.inert=true;f.dataset.sgFooter='1';var nf=node('footer','ek-market-foot');nf.append(node('span','','ELKEN · SINGAPORE  /  DEMO　'),a('About Elken','about-us/','',shop),d.createTextNode('　·　'),a('Contact Us','contact-us/','',shop),d.createTextNode('　·　'),a('Blog','blog/category/all/','',shop));f.after(nf);}
  var observedHeader,headerObserver;
  function trackHeader(){
    if(!path||path==='homepage-original-version')return;
    var h=d.getElementById('ekn');if(!h||h===observedHeader)return;observedHeader=h;
    if(headerObserver)headerObserver.disconnect();
    var html=d.documentElement;html.classList.add('ek-inner-nav');
    function measure(){var pos=getComputedStyle(h).position, pinned=pos==='fixed'||pos==='sticky',height=pinned?Math.ceil(h.getBoundingClientRect().height):0;html.style.setProperty('--ek-nav-obstruction',height+'px');html.classList.toggle('ek-fixed-inner',pos==='fixed');}
    measure();if(window.ResizeObserver){headerObserver=new ResizeObserver(measure);headerObserver.observe(h);}else window.addEventListener('resize',measure);
  }
  function start(){nav();trackHeader();renderWP();foot();if(m.sg){var rf=d.querySelector('main.shell footer');if(rf)rf.textContent='ELKEN Singapore · '+t('Account services','Perkhidmatan akaun','账号服务');var epp=d.querySelector('#memberEppOnly');if(epp)epp.closest('label').hidden=true;}walk(d.body);
    d.addEventListener('submit',function(e){var f=e.target;if(f.tagName!=='FORM'||(f.method||'get').toLowerCase()!=='get'||new URL(f.action||location.href,d.baseURI).origin!==location.origin)return;var field=f.querySelector('input[name="country"]');if(field&&field.type!=='hidden')return;if(!field){field=node('input');field.type='hidden';field.name='country';f.append(field);}field.value=m.code;},true);
    ['click','auxclick','contextmenu'].forEach(function(k){d.addEventListener(k,function(e){var link=e.target.closest&&e.target.closest('a[href]');if(link)stamp(link);},true);});
    var ob=new MutationObserver(function(list){var header=false;list.forEach(function(r){if(r.type==='attributes'){stamp(r.target);return;}r.addedNodes.forEach(function(n){if(n.nodeType!==1)return;walk(n);if(n.id==='ekn'||n.classList.contains('ekn-util')||n.querySelector('#ekn,.ekn-util__group--right'))header=true;});});if(header){nav();trackHeader();}});ob.observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
    d.addEventListener('change',function(e){if(!e.target.matches('.ek-site-lang__select'))return;refreshLibraryLinks();setTimeout(function(){d.querySelectorAll('.ek-country-choice').forEach(function(x){x.replaceWith(selector());});renderWP();},0);});
    window.addEventListener('pageshow',refreshLibraryLinks);
    window.addEventListener('storage',function(e){if(!e.key||e.key==='ek_site_lang')refreshLibraryLinks();});
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
