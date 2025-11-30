(function(){
  class Booking {
    constructor(id,userId,vehicleId,date){ this.id=id;this.userId=userId;this.vehicleId=vehicleId;this.date=date; }
    getBookingDetails(){ return {id:this.id,userId:this.userId,vehicleId:this.vehicleId,date:this.date}; }
  }
  window.Booking=Booking;
})();