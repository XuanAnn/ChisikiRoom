package com.chisikiroom.administration.application;

import com.chisikiroom.administration.infrastructure.persistence.repository.AdminRepository;
import com.chisikiroom.chat.application.ChatService;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ClientActivityService {

    private final ClientMonitor monitor;
    private final ChatService chat;
    private final AdminRepository repository;

    public ClientActivityService(
        ClientMonitor monitor,
        ChatService chat,
        AdminRepository repository
    ) {
        this.monitor = monitor;
        this.chat = chat;
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public void update(UUID user, UUID clientId, String ip, UUID roomId, String view) {
        String roomName = null;
        if (roomId != null) {
            chat.requireMember(roomId, user);
            roomName = repository.roomName(roomId);
        }
        monitor.touch(clientId, user, ip, roomId, roomName, view);
    }
}
