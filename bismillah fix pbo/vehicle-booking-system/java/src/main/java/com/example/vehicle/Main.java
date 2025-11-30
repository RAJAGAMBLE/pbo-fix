package com.example.vehicle;

public class Main {
    public static void main(String[] args) {
        // Create instances with String IDs to be consistent with Booking
        Vehicle vehicle1 = new Vehicle("V001", "Toyota Camry", "Sedan", 30.0);
        User user1 = new User("U001", "John Doe", "john@example.com");
        Booking booking1 = new Booking("B001", user1.getUserId(), vehicle1.getId(), "2023-10-01");

        // Display vehicle details
        System.out.println("Vehicle Name: " + vehicle1.getName());
        System.out.println("Vehicle Type: " + vehicle1.getType());
        System.out.println("Vehicle Price: $" + vehicle1.getPrice() + " per day");

        // Display user details
        System.out.println("User Name: " + user1.getName());
        System.out.println("User Email: " + user1.getEmail());

        // Display booking details
        System.out.println("Booking ID: " + booking1.getBookingId());
        System.out.println("Booking Date: " + booking1.getDate());
    }
}