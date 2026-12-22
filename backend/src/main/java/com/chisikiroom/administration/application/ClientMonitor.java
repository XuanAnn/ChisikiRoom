package com.chisikiroom.administration.application;

import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Component;

@Component
public class ClientMonitor {

    public record Client(
        UUID clientId,
        UUID userId,
        String ip,
        UUID roomId,
        String roomName,
        String view,
        Instant lastSeen
    ) {}

    private final Map<UUID, Client> clients = new LinkedHashMap<>();

    public synchronized void touch(
        UUID clientId,
        UUID userId,
        String ip,
        UUID roomId,
        String roomName,
        String view
    ) {
        Instant now = Instant.now();
        clients
            .entrySet()
            .removeIf(entry -> entry.getValue().lastSeen().isBefore(now.minusSeconds(75)));
        Client existing = clients.get(clientId);
        if (existing != null && !existing.userId().equals(userId)) {
            return;
        }
        clients.remove(clientId);
        clients.put(clientId, new Client(clientId, userId, ip, roomId, roomName, view, now));
        if (clients.size() > 5000) {
            clients.remove(clients.keySet().iterator().next());
        }
    }

    public synchronized List<Client> active() {
        Instant cutoff = Instant.now().minusSeconds(75);
        return clients
            .values()
            .stream()
            .filter(client -> !client.lastSeen().isBefore(cutoff))
            .toList();
    }
}
