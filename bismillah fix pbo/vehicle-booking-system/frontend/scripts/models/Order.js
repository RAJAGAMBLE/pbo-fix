(function(){
  class Order {
    constructor(id,customer,route,payment=null,driver=null){ this.id=id;this.customer=customer;this.route=route;this.payment=payment;this.driver=driver;this.status='created'; }
    createOrder(){ this.status='created'; return {id:this.id,customer:this.customer?this.customer.id:null,status:this.status}; }
    processPayment(){ if(!this.payment) return {success:false}; const res=this.payment.processPayment(this.customer); if(res.success)this.status='paid'; return res; }
    finishOrder(){ this.status='finished'; return {id:this.id,status:this.status}; }
  }
  window.Order=Order;
})();