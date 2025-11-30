(function(){
  class Motor extends window.Vehicle {
    constructor(id,model,plate,cc=150){ super(id,model,plate); this.cc=cc; }
    displayVehicleInfo(){ return `Motor ${this._model} (${this._id}) - Plat:${this._plate}`; }
  }
  window.Motor=Motor;
})();