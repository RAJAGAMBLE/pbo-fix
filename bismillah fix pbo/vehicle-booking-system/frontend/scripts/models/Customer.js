(function(){
  class Customer extends window.User {
    constructor(id,name,phone){ super(id,name,phone); this.tripHistory=[]; this.walletBalance=0; }
    displayInfo(){ return `Customer: ${this._name} (${this._id})`;}
    pesanOrder(o){ this.tripHistory.push(o); }
  }
  window.Customer=Customer;
})();