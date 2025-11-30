# Vehicle Booking System

## Overview
This is a lightweight demo application showing a Java backend (simple HttpServer) and a static JavaScript frontend. The backend serves the frontend assets and provides a few JSON endpoints for vehicles and bookings. Data is stored in-memory for demo purposes.

## Project Structure (short)
```
vehicle-booking-system/
├─ frontend/                # Single-page frontend (HTML/CSS/JS)
├─ java/                    # Java source (SimpleServer and model classes)
├─ data/                    # sample data
├─ scripts/                 # optional helper scripts (PowerShell)
├─ README.md
└─ LICENSE
```

## Quick: Compile & Run (Windows PowerShell)
If you'd rather keep things simple (no helper scripts), use these commands from the workspace root.

1) Change into the project folder (if not already):

```powershell
cd "D:\bismillah fix pbo\vehicle-booking-system"
```

2) Compile the Java sources (only needed when sources change):

```powershell
# Compile the main server class only
javac -d out -sourcepath java/src/main/java java/src/main/java/com/example/vehicle/SimpleServer.java

# Or compile all Java files under the source tree
Get-ChildItem -Path java\src\main\java -Recurse -Filter *.java | ForEach-Object { $_.FullName } | %{ javac -d out -sourcepath java/src/main/java $_ }
```

3) Run the server (keep the terminal open):

```powershell
java -cp out com.example.vehicle.SimpleServer
```

4) Open the frontend in your browser:

- Visit `http://localhost:8000/` to open the app.

Notes:
- The server listens on port `8000` by default. If the port is already in use, stop the other process (for example, using Task Manager or `Get-Process | Where-Object { $_.Id -eq <pid> } | Stop-Process`).
- To stop the Java server, return to the terminal where it is running and press `Ctrl+C`.

## Optional: Helper scripts
If you prefer convenience, the `scripts/run-server.ps1` helper can stop any process on port 8000 and launch the server in a new PowerShell window. Use the wrapper `run-server.ps1` from the workspace root. Those scripts are optional — the simple steps above work without them.

## License
This project is licensed under the MIT License. See the `LICENSE` file for details.