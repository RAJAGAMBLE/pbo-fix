(function(){
  class Driver extends window.User {
    constructor(id,name,phone,vehicle=null){ super(id,name,phone); this.vehicle=vehicle;}
    displayInfo(){ return `Driver: ${this._name} (${this._id})`; }
    terimaOrder(o){ o.driver=this; }
  }
  window.Driver=Driver;
})();