/* Shared tender selector for the local checkout and registration payment simulations.
   This is a display catalogue, not a payment processor or financing eligibility rule. */
(function () {
  'use strict';
  var groups = [
    ['Cash', [['CASH', 'Cash']]],
    ['Online Payment Gateway', [['IPAY88', 'Ipay88']]],
    ['Aeon', [['AEON', 'Aeon']]],
    ['Credit Card', [['CREDIT_CARD_MEGA', 'Credit Card (MEGA)'], ['CREDIT_CARD', 'Credit Card'], ['CREDIT_CARD_ELKEN_PAY', 'Credit Card (Elken Pay)']]],
    ['Mpos', [['MPOS', 'MPOS']]],
    ['Discount Voucher', [['DISCOUNT_VOUCHER', 'Discount Voucher']]],
    ['Direct Banking', [['DIRECT_BANKING', 'Direct Banking']]],
    ['House Cheque', [['HOUSE_CHEQUE', 'House Cheque']]],
    ['Upayme', [['UPAYME', 'UPayMe']]],
    ['Elken Pay', [['ELKEN_PAY_UPGRADE', 'Elken Pay UPGRADE']]],
    ['Gkash', [['GKASH', 'Gkash']]],
    ['CHAILEASE', [['CHAILEASE', 'CHAILEASE']]]
  ];
  var labels = new Map();
  groups.forEach(function (group) { group[1].forEach(function (entry) { labels.set(entry[0], entry[1]); }); });
  var copy = {
    en: ['Selected method', 'Not selected'],
    bm: ['Kaedah dipilih', 'Belum dipilih'],
    cn: ['已选支付方式', '尚未选择']
  };
  function render(selected, language) {
    var text = copy[language] || copy.en;
    // Only fixed catalogue and UI literals are inserted into the markup.
    return '<div class="ek-tender-picker"><div class="ek-tenders">' + groups.map(function (group) {
      var multi = group[1].length > 1;
      return '<fieldset class="ek-tender-group' + (multi ? ' ek-tender-family' : '') + '"><legend>' + group[0] + '</legend><div class="ek-tender-options">' + group[1].map(function (entry) {
        var caption = (entry[0] === 'IPAY88') ? '<small>' + group[0] + '</small>' : '';
        return '<label class="ek-tender"><input type="radio" name="method" value="' + entry[0] + '"' + (selected === entry[0] ? ' checked' : '') + '><span>' + entry[1] + '</span>' + caption + '</label>';
      }).join('') + '</div></fieldset>';
    }).join('') + '</div><div class="ek-tender-summary"><span>' + text[0] + '</span><output>' + (labels.get(selected) || text[1]) + '</output></div></div>';
  }
  function bind(container) {
    var picker = container.querySelector('.ek-tender-picker');
    if (!picker) return;
    picker.addEventListener('change', function (event) {
      var input = event.target;
      if (input.matches('input[name="method"]:checked') && labels.has(input.value)) picker.querySelector('output').textContent = labels.get(input.value);
    });
  }
  window.ElkenPaymentMethods = Object.freeze({ render: render, bind: bind, label: function (id) { return labels.get(id) || ''; } });
})();
