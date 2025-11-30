(function(){
  class Route {
    constructor(origin,destination,distance=0){ this.origin=origin;this.destination=destination;this.distance=distance; }
    getRoute(){ return {origin:this.origin,destination:this.destination,distance:this.distance}; }
  }
  window.Route=Route;
})();