(function(){
  class Payment {
    constructor(amount=0){ if(new.target===Payment) throw new Error('abstract'); this._amount=amount; }
    setAmount(a){ this._amount=a; } getAmount(){return this._amount}
    processPayment(customer){ throw new Error('implement processPayment');}
  }
  window.Payment=Payment;
})();