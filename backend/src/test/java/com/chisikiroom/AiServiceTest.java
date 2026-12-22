package com.chisikiroom;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.chisikiroom.ai.application.AiService;
import com.chisikiroom.battle.application.BattleService;
import com.chisikiroom.practice.application.PracticeService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class AiServiceTest {

    @Test
    void unfinishedPracticeCannotBeExplained() {
        var practice = mock(PracticeService.class);
        var user = UUID.randomUUID();
        var id = UUID.randomUUID();
        when(practice.get(user, id)).thenReturn(
            new PracticeService.Attempt(id, id, "Test", List.of(), List.of(), null, null, null)
        );
        var service = new AiService(
            practice,
            mock(BattleService.class),
            new ObjectMapper(),
            "",
            "test"
        );
        var failure = assertThrows(ResponseStatusException.class, () ->
            service.explain(user, "practice", id, 0, null)
        );
        assertEquals(409, failure.getStatusCode().value());
    }

    @Test
    void openBattleCannotBeExplained() {
        var battles = mock(BattleService.class);
        var snapshot = mock(BattleService.Snapshot.class);
        var round = mock(BattleService.RoundView.class);
        var id = UUID.randomUUID();
        var user = UUID.randomUUID();
        var roundId = UUID.randomUUID();
        when(battles.snapshot(id, user)).thenReturn(snapshot);
        when(snapshot.round()).thenReturn(round);
        when(round.id()).thenReturn(roundId);
        when(round.status()).thenReturn("OPEN");
        var service = new AiService(
            mock(PracticeService.class),
            battles,
            new ObjectMapper(),
            "",
            "test"
        );
        assertEquals(
            409,
            assertThrows(ResponseStatusException.class, () ->
                service.explain(user, "battle", id, 0, roundId)
            )
                .getStatusCode()
                .value()
        );
    }

    @Test
    void missingKeyFailsWithoutCallingProvider() {
        var service = new AiService(
            mock(PracticeService.class),
            mock(BattleService.class),
            new ObjectMapper(),
            "",
            "test"
        );
        assertEquals(
            503,
            assertThrows(ResponseStatusException.class, () ->
                service.generate(List.of(new AiService.Turn("user", "Hi")))
            )
                .getStatusCode()
                .value()
        );
    }
}
