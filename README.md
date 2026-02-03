# Interest Accumulator

A daily interest calculation service for wallet management built with Express.js, TypeScript, and PostgreSQL.

## Features

- **Daily Interest Calculation**: Automatically calculate and accrue daily interest on wallets based on a configurable annual interest rate
- **Precision Arithmetic**: Uses Decimal.js for accurate decimal calculations to avoid floating-point errors
- **Idempotent Operations**: Interest accrual for the same wallet on the same date is only processed once
- **Database Transactions**: Ensures data consistency with atomic transactions
- **Ledger Tracking**: Maintains a complete ledger of all interest transactions
- **RESTful API**: Easy-to-use HTTP endpoints for interest operations

## Prerequisites

- **Node.js** (v18 or higher)
- **npm** (v9 or higher)
- **PostgreSQL** (v12 or higher)

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Bongo-George/The-Interest-Accumulator.git
   cd The-Interest-Accumulator
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your configuration:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_NAME=interest_db
   ANNUAL_INTEREST_RATE=0.275
   PORT=3000
   ```

## Database Setup

1. **Create the database**
   ```bash
   createdb interest_db
   ```

2. **Run migrations**
   ```bash
   npm run migrate
   ```

3. **Seed demo data**
   ```bash
   npm run seed
   ```

## Running the Application

### Development Mode
```bash
npm run dev
```
The server will start on `http://localhost:3000`

### Production Build
```bash
npm run build
npm start
```

## API Endpoints

### Health Check
- **GET** `/health`
- Returns server status and current timestamp
- **Response**: `{ "status": "ok", "timestamp": "2026-02-03T..." }`

### Accrue Daily Interest

#### Accrue Interest to All Wallets
- **POST** `/api/accrue-daily-interest`
- **Body**: `{}` (empty or omit body)
- **Response**: 
  ```json
  {
    "success": true,
    "data": {
      "accrualDate": "2026-02-03",
      "walletsProcessed": 2,
      "totalInterestAccrued": "1.51081671",
      "results": [...]
    }
  }
  ```

#### Accrue Interest to Specific Wallet
- **POST** `/api/accrue-daily-interest`
- **Body**:
  ```json
  {
    "walletId": 1
  }
  ```
- **Response**: Same format with results for single wallet

#### Accrue Interest for Specific Date
- **POST** `/api/accrue-daily-interest`
- **Body**:
  ```json
  {
    "accrualDate": "2025-02-03"
  }
  ```

#### Accrue Interest for Specific Wallet on Specific Date
- **POST** `/api/accrue-daily-interest`
- **Body**:
  ```json
  {
    "walletId": 1,
    "accrualDate": "2025-02-03"
  }
  ```

## Testing

Run tests with coverage:
```bash
npm run test
```

## Project Structure

```
├── config/
│   └── database.js              # Database configuration
├── src/
│   ├── app.ts                   # Express app setup
│   ├── index.ts                 # Server entry point
│   ├── config/
│   │   └── database.ts          # Database connection
│   ├── models/
│   │   ├── index.ts             # Model exports
│   │   ├── Wallet.ts            # Wallet model
│   │   └── Ledger.ts            # Ledger model
│   ├── routes/
│   │   └── interest.routes.ts   # Interest API routes
│   ├── services/
│   │   └── InterestService.ts   # Interest calculation logic
│   ├── migrations/              # Database migrations
│   └── seeders/                 # Database seeders
├── tests/
│   └── InterestService.test.ts  # Service tests
├── jest.config.js               # Jest configuration
├── tsconfig.json                # TypeScript configuration
├── package.json                 # Project dependencies
└── README.md                    # This file
```

## Key Features Explained

### Daily Interest Calculation
The service calculates daily interest using the formula:
- **Daily Rate** = Annual Rate / Days in Year (365 or 366 for leap years)
- **Interest** = Wallet Balance × Daily Rate

### Idempotent Operations
When accruing interest for a wallet on a specific date:
- System checks if interest was already accrued for that date
- If yes, returns the previous result without recalculating
- If no, calculates and applies interest once

### Ledger Entries
Each interest accrual creates a ledger entry with:
- Wallet ID
- Interest amount
- Transaction date
- Description with interest rate and date

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| DB_HOST | localhost | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_USER | postgres | PostgreSQL user |
| DB_PASSWORD | (required) | PostgreSQL password |
| DB_NAME | interest_db | Database name |
| ANNUAL_INTEREST_RATE | 0.275 | Annual interest rate (27.5% p.a.) |
| PORT | 3000 | Server port |

## Error Handling

### Common Errors

**EADDRINUSE: address already in use :::3000**
- Another process is using port 3000
- Kill the process: `taskkill /PID <PID> /F` (Windows)

**relation "Wallets" does not exist**
- Migrations haven't been run
- Solution: `npm run migrate`

**Database connection failed**
- Check PostgreSQL is running
- Verify .env credentials
- Confirm database exists

## Development Tips

1. **TypeScript Compilation**: Run `npm run build` to check for type errors
2. **Watch Mode**: Use `npm run dev` for automatic reload on file changes
3. **Database Reset**: 
   ```bash
   npm run migrate:undo
   npm run migrate
   npm run seed
   ```

## Testing in Postman

1. Start the server: `npm run dev`
2. Import the API endpoints above
3. Test POST requests to `/api/accrue-daily-interest` with different body parameters
4. Verify idempotency by calling the same endpoint twice

## License

ISC

## Support

For issues or questions, please contact the development team or open an issue in the repository.
