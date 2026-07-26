import { DatabaseService } from "./config/database.js";
import { type Db, ObjectId } from "mongodb";
import { DriverRepository } from "./repositories/driver.repository.js";

async function seedDriverData(db: Db): Promise<void> {
    const collection = db.collection('drivers');
    const count = await collection.countDocuments();
    if (count >= 10_000_000) {
        console.log(`ℹ️ Collection already contains ${count.toLocaleString()} drivers. Skipping seed.`);
        return;
    }

    const TOTAL_RECORDS = 10;
    const BATCH_SIZE = 10_000;
    const vehicleTypes: Array<'CAR' | 'TUK' | 'BIKE'> = ['CAR', 'TUK', 'BIKE'];
    const zones = ['Colombo 01', 'Colombo 03', 'Colombo 07', 'Kandy', 'Galle', 'Negombo', 'Jaffna'];

    console.log(`🚀 Starting ingestion of ${TOTAL_RECORDS.toLocaleString()} records...`);
    const startTime = Date.now();

    for (let i = count; i < TOTAL_RECORDS; i += BATCH_SIZE) {
        const batch = [];

        for (let j = 0; j < BATCH_SIZE; j++) {
            const randomVehicle = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
            const randomZone = zones[Math.floor(Math.random() * zones.length)];
            const randomRating = parseFloat((Math.random() * (5.0 - 1.0) + 1.0).toFixed(1));

            batch.push({
                userId: new ObjectId(),
                vehicleType: randomVehicle,
                vehicleNumber: `WP-${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}-${Math.floor(1000 + Math.random() * 9000)}`,
                isAvailable: Math.random() < 0.5,
                activeRideIds: [],
                preferredZones: [randomZone, 'Colombo 03'],
                rating: randomRating
            });
        }

        await collection.insertMany(batch, { ordered: false });

        const processed = i + BATCH_SIZE;
        const progressPercent = ((processed / TOTAL_RECORDS) * 100).toFixed(1);
        console.log(`📦 Inserted: ${processed.toLocaleString()} / ${TOTAL_RECORDS.toLocaleString()} (${progressPercent}%)`);
    }

    const duration = ((Date.now() - startTime) / 1000 / 60).toFixed(2);
    console.log(`✅ Completed seeding 10M records in ${duration} minutes!`);
}

async function startServer() {
    const deServer: Db = await DatabaseService.connect();

    try {
        const driverRepo = new DriverRepository(deServer);

        await driverRepo.initializeSchemaAndIndexes();

        await seedDriverData(deServer);

        console.log('\n--- Running Dynamic Search Filter ---');
        const matchedDrivers = await driverRepo.findAvailableDriversForRide('CAR', 'Colombo 03', 4.5);
        console.log(`Found ${matchedDrivers.length} Matched Driver(s) (Showing top 5):`);
        console.log(matchedDrivers.slice(0, 5));

        console.log('\n--- Running Explain Plan (Performance Analysis) ---');
        const stats = await driverRepo.getSearchExecutionState("CAR", 'Colombo 03', 4.5);
        const executionStats = stats.executionStats;

        const winningStage =
            stats.queryPlanner?.winningPlan?.stage === 'FETCH'
                ? `${stats.queryPlanner?.winningPlan?.stage} -> ${stats.queryPlanner?.winningPlan?.inputStage?.stage}`
                : stats.queryPlanner?.winningPlan?.stage;

        console.log(`📊 Total Keys Examined: ${executionStats.totalKeysExamined}`);
        console.log(`📊 Total Docs Examined: ${executionStats.totalDocsExamined}`);
        console.log(`📊 Execution Time (ms): ${executionStats.executionTimeMillis}ms`);
        console.log(`⚡ Winning Plan Stage: ${winningStage}`);

    } catch (error) {
        console.error("Failed to start server process: ", error);
        process.exit(1);
    } finally {
        await DatabaseService.disconnect();
    }
}

startServer();