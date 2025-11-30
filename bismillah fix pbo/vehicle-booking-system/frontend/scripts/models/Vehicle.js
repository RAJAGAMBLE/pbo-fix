(function(){
  class Vehicle {
    constructor(id,model,plateNumber){
      if(new.target===Vehicle) throw new Error('Cannot instantiate abstract Vehicle');
      this._id=id;this._model=model;this._plate=plateNumber;
    }
    get id(){return this._id}
    get model(){return this._model}
    get plateNumber(){return this._plate}
    getModel(){return this._model}
    displayVehicleInfo(){throw new Error('implement displayVehicleInfo')}
  }
  window.Vehicle=Vehicle;
})();