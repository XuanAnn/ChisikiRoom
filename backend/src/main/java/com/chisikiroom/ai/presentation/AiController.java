package com.chisikiroom.ai.presentation;

import com.chisikiroom.ai.application.AiService;
import com.chisikiroom.common.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiService ai;

    public AiController(AiService ai) {
        this.ai = ai;
    }

    public record Message(
        @Pattern(regexp = "user|assistant") @NotNull String role,
        @NotBlank @Size(max = 3000) String content
    ) {}

    public record Chat(@NotEmpty @Size(max = 12) List<@NotNull @Valid Message> messages) {}

    public record Explain(
        @NotNull @Pattern(regexp = "practice|battle") String kind,
        @NotNull UUID resourceId,
        @Min(0) int index,
        UUID roundId
    ) {}

    @PostMapping("/chat")
    public AiService.Answer chat(Authentication auth, @Valid @RequestBody Chat input) {
        CurrentUser.id(auth);
        return ai.generate(
            input
                .messages()
                .stream()
                .map(message -> new AiService.Turn(message.role(), message.content()))
                .toList()
        );
    }

    @PostMapping("/explain")
    public AiService.Answer explain(Authentication auth, @Valid @RequestBody Explain input) {
        return ai.explain(
            CurrentUser.id(auth),
            input.kind(),
            input.resourceId(),
            input.index(),
            input.roundId()
        );
    }

    public record BattleReview(@NotNull UUID resourceId) {}

    @PostMapping("/battle-review")
    public AiService.Answer review(Authentication auth, @Valid @RequestBody BattleReview input) {
        return ai.reviewBattle(CurrentUser.id(auth), input.resourceId());
    }
}
