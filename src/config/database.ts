import {MongoClient, Db, type MongoClientOptions} from 'mongodb';

export class DatabaseService {
    private static client: MongoClient | null = null;
    private static dbInstance: Db | null = null;
    private static readonly uri = "mongodb://localhost:27017/?replicaSet=rs0";
    private static readonly dbName = "rideshare_db";

    public static async connect(): Promise<Db> {
        if (this.dbInstance) return this.dbInstance;

        try {

           this.client = new MongoClient(this.uri, {
                maxPoolSize: 10,
                minPoolSize: 2,
                serverSelectionTimeoutMS: 5000
            } as MongoClientOptions)

            await this.client.connect();
            console.log("Type-Safe MongoDb Native Driver Connected!");

            this.dbInstance = this.client.db(this.dbName);
            return this.dbInstance;


        }catch (error) {
            console.error("MongoDB Connection Error:", error);
            throw new Error("Database connection failed to boot runtime application service.");
        }
    }

    public static getClient(): MongoClient{
        if (!this.client){
            throw new Error("Database client is not initialized..")
        }
        return this.client;
    }

    public static async disconnect(){
        if (this.client){
            await this.client.close();
            this.client = null;
            this.dbInstance = null;
        }

    }
}