(function(){
  class WalletPayment extends window.Payment {
    constructor(amount=0){ super(amount); }
    processPayment(customer){
      const bal = customer && customer.walletBalance ? customer.walletBalance : 0;
      if(bal >= this._amount){ if(customer) customer.walletBalance -= this._amount; return {success:true,method:'wallet',remaining: (bal - this._amount)} }
      return {success:false,method:'wallet',reason:'Insufficient'};
    }
  }
  window.WalletPayment=WalletPayment;
})();