package com.example.vehicle;

/*
 Simplified Order class with explicit initialization for all fields,
 plus getters/setters and toString().
*/
public class Order {
    private String id;
    private User customer;
    private User driver;
    private String route;
    private Object payment;
    private String status;

    public Order(String id, User customer, String route){
        this.id = id;
        this.customer = customer;
        this.route = (route != null) ? route : "";
        this.driver = null;    // explicitly initialized
        this.payment = null;   // explicitly initialized
        this.status = "created";
    }

    // getters/setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public User getCustomer() { return customer; }
    public void setCustomer(User customer) { this.customer = customer; }

    public User getDriver() { return driver; }
    public void setDriver(User driver) { this.driver = driver; }

    public String getRoute() { return route; }
    public void setRoute(String route) { this.route = (route != null) ? route : ""; }

    public Object getPayment() { return payment; }
    public void setPayment(Object payment) { this.payment = payment; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String createOrder(){
        this.status = "created";
        return "Order "+id+" created for customer "+(customer != null ? customer.getName() : "unknown");
    }
    public String processPayment(){
        if(payment==null) return "No payment method set";
        // demo: accept any non-null payment object
        this.status = "paid";
        return "Payment processed (demo)";
    }
    public String finishOrder(){ this.status = "finished"; return "Order finished"; }

    @Override
    public String toString() {
        return "Order{" +
                "id='" + id + '\'' +
                ", customer=" + (customer != null ? customer.getName() : "null") +
                ", driver=" + (driver != null ? driver.getName() : "null") +
                ", route='" + route + '\'' +
                ", payment=" + (payment != null ? payment.toString() : "null") +
                ", status='" + status + '\'' +
                '}';
    }
}