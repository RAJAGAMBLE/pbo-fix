(function(){
  class Mobil extends window.Vehicle {
    constructor(id,model,plate,seats=4){ super(id,model,plate); this.seats=seats; }
    displayVehicleInfo(){ return `Mobil ${this._model} (${this._id}) - Plat:${this._plate}`; }
  }
  window.Mobil=Mobil;
})();