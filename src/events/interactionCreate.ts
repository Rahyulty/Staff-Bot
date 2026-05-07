import {
    Interaction,
    ChatInputCommandInteraction,
    ButtonInteraction,
    ModalSubmitInteraction,
} from 'discord.js';
import { handleSetupRequest } from '../commands/setup-request';
import { handleEditPanel } from '../commands/edit-panel';
import { handleDeletePanel } from '../commands/delete-panel';
import { handleListPanels } from '../commands/list-panels';
import { handleButtonSubmit } from '../handlers/buttonSubmit';
import { handleModalSubmit } from '../handlers/modalSubmit';
import { handleReviewAction } from '../handlers/reviewAction';
import { handleTicketAction } from '../handlers/ticketAction';

const commandHandlers: Record<string, (interaction: ChatInputCommandInteraction) => Promise<void>> = {
    'setup-request': handleSetupRequest,
    'edit-panel': handleEditPanel,
    'delete-panel': handleDeletePanel,
    'list-panels': handleListPanels,
};

export async function onInteractionCreate(interaction: Interaction): Promise<void> {
    try {
        if (interaction.isChatInputCommand()) {
            const handler = commandHandlers[interaction.commandName];
            if (handler) await handler(interaction);
            return;
        }

        if (interaction.isButton()) {
            await routeButton(interaction);
            return;
        }

        if (interaction.isModalSubmit()) {
            await routeModal(interaction);
            return;
        }
    } catch (error) {
        console.error('Interaction error:', error);
        const reply = { content: 'An error occurred while processing this interaction.', ephemeral: true };
        if (interaction.isRepliable()) {
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(reply).catch(() => {});
            } else {
                await interaction.reply(reply).catch(() => {});
            }
        }
    }
}

async function routeButton(interaction: ButtonInteraction): Promise<void> {
    const customId = interaction.customId;

    if (customId.startsWith('submit_request:')) {
        return handleButtonSubmit(interaction);
    }

    if (customId.startsWith('approve:') || customId.startsWith('deny:') || customId.startsWith('ticket:')) {
        return handleReviewAction(interaction);
    }

    if (customId.startsWith('ticket_approve:') || customId.startsWith('ticket_deny:') || customId.startsWith('ticket_close:')) {
        return handleTicketAction(interaction);
    }
}

async function routeModal(interaction: ModalSubmitInteraction): Promise<void> {
    const customId = interaction.customId;

    if (customId.startsWith('request_modal:')) {
        return handleModalSubmit(interaction);
    }

    if (customId.startsWith('approve_reason:') || customId.startsWith('deny_reason:')) {
        return handleReviewAction(interaction as any);
    }

    if (customId.startsWith('ticket_approve_reason:') || customId.startsWith('ticket_deny_reason:')) {
        return handleTicketAction(interaction as any);
    }
}
