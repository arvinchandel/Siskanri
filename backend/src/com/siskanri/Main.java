package com.siskanri;

import com.siskanri.config.AppConfig;
import com.siskanri.db.DatabaseSeeder;
import com.siskanri.db.DbManager;
import com.siskanri.http.ApiRouter;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.util.concurrent.Executors;

/**
 * Siskanri Core Java 21 + JDBC + MySQL Backend Entry Point.
 */
public final class Main {
    public static void main(String[] args) throws Exception {
        DbManager.ping();
        DatabaseSeeder.seedIfEmpty();

        int port = AppConfig.serverPort();
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/", new ApiRouter());
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        Runtime.getRuntime().addShutdownHook(new Thread(() -> server.stop(1)));
        server.start();
        System.out.println("Siskanri Java 21 backend listening on http://127.0.0.1:" + port);
    }
}
