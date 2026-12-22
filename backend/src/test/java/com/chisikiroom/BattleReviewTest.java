package com.chisikiroom;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.chisikiroom.battle.application.BattleService;
import com.chisikiroom.battle.infrastructure.persistence.entity.BattleEntity;
import com.chisikiroom.battle.infrastructure.persistence.entity.BattlePlayerEntity;
import com.chisikiroom.battle.infrastructure.persistence.repository.BattleRepository;
import com.chisikiroom.chat.application.ChatService;
import com.chisikiroom.quiz.application.QuizService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class BattleReviewTest {

    @Test
    void unfinishedBattleAndNonparticipantCannotReadReview() {
        var repository = mock(BattleRepository.class);
        var id = UUID.randomUUID();
        var user = UUID.randomUUID();
        var battle = new BattleEntity();
        battle.id = id;
        battle.status = "IN_PROGRESS";
        when(repository.findBattle(id)).thenReturn(Optional.of(battle));
        var service = new BattleService(
            repository,
            mock(ChatService.class),
            mock(QuizService.class),
            new ObjectMapper(),
            Clock.systemUTC()
        );
        assertEquals(
            403,
            assertThrows(ResponseStatusException.class, () -> service.reviewAnswers(id, user))
                .getStatusCode()
                .value()
        );
        when(repository.findPlayer(id, user)).thenReturn(Optional.of(new BattlePlayerEntity()));
        assertEquals(
            409,
            assertThrows(ResponseStatusException.class, () -> service.reviewAnswers(id, user))
                .getStatusCode()
                .value()
        );
        verify(repository, never()).findRound(any(), anyInt());
    }
}
