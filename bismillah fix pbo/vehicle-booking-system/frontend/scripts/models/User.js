(function(){
  class User {
    constructor(id,name,phone){
      if(new.target===User) throw new Error('Cannot instantiate abstract User');
      this._id=id;this._name=name;this._phone=phone;
    }
    get id(){return this._id}
    get name(){return this._name}
    get phone(){return this._phone}
    displayInfo(){throw new Error('displayInfo must be implemented')}
  }
  window.User=User;
})();