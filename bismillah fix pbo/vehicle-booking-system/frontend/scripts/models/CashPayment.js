(function(){
  class CashPayment extends window.Payment {
    processPayment(customer){ return {success:true,method:'cash',amount:this._amount}; }
  }
  window.CashPayment=CashPayment;
})();