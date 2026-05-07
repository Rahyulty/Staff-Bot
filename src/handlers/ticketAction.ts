import {
    ButtonInteraction,
    ModalSubmitInteraction,
    ModalBuilder,
    ActionRowBuilder,
    TextInputBuilder,
    TextInputStyle,
    TextChannel,
    EmbedBuilder,
} from 'discord.js';
import {
    getRequestById,
    getRequestByTicketChannel,
    getPanelById,
    updateRequestStatus,
} from '../database/db';
import { buildReviewEmbed, buildLogEmbed, Colors } from '../utils/embeds';

export async function handleTicketAction(interaction: ButtonInteraction | ModalSubmitInteraction): Promise<void> {
    if (interaction.isModalSubmit()) {
        return handleTicketReasonModal(interaction);
    }

    const button = interaction as ButtonInteraction;
    const [action, requestIdStr] = button.customId.split(':');
    const requestId = parseInt(requestIdStr);
    const request = getRequestById(requestId);

    if (!request) {
        await button.reply({ content: 'This request no longer exists.', ephemeral: true });
        return;
    }

    if (request.status !== 'pending') {
        await button.reply({ content: `This request has already been **${request.status}**.`, ephemeral: true });
        return;
    }

    if (action === 'ticket_approve') {
        const modal = new ModalBuilder()
            .setCustomId(`ticket_approve_reason:${requestId}`)
            .setTitle('Approve Request')
            .addComponents(
                new ActionRowBuilder<TextInputBuilder>().addComponents(
                    new TextInputBuilder()
                        .setCustomId('reason')
                        .setLabel('Reason (optional)')
                        .setStyle(TextInputStyle.Paragraph)
                        .setRequired(false)
                        .setPlaceholder('Enter a reason for approval...')
                )
            );
        await button.showModal(modal);
        return;
    }

    if (action === 'ticket_deny') {
        const modal = new ModalBuilder()
            .setCustomId(`ticket_deny_reason:${requestId}`)
            .setTitle('Deny Request')
            .addComponents(
                new ActionRowBuilder<TextInputBuilder>().addComponents(
                    new TextInputBuilder()
                        .setCustomId('reason')
                        .setLabel('Reason (required)')
                        .setStyle(TextInputStyle.Paragraph)
                        .setRequired(true)
                        .setPlaceholder('Enter a reason for denial...')
                )
            );
        await button.showModal(modal);
        return;
    }

    if (action === 'ticket_close') {
        await handleTicketClose(button, requestId);
        return;
    }
}

async function handleTicketReasonModal(interaction: ModalSubmitInteraction): Promise<void> {
    const [action, requestIdStr] = interaction.customId.split(':');
    const requestId = parseInt(requestIdStr);
    const status = action === 'ticket_approve_reason' ? 'approved' : 'denied';
    const reason = interaction.fields.getTextInputValue('reason') || null;

    const request = getRequestById(requestId);
    if (!request) {
        await interaction.reply({ content: 'This request no longer exists.', ephemeral: true });
        return;
    }

    if (request.status !== 'pending') {
        await interaction.reply({ content: `This request has already been **${request.status}**.`, ephemeral: true });
        return;
    }

    const panel = getPanelById(request.panel_id);
    if (!panel) {
        await interaction.reply({ content: 'The panel for this request no longer exists.', ephemeral: true });
        return;
    }

    updateRequestStatus(requestId, status, interaction.user.id, reason);

    const fieldsData = JSON.parse(request.fields_data) as Record<string, string>;
    const submitter = await interaction.client.users.fetch(request.user_id);
    const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

    // Update the ticket message embed
    const updatedEmbed = buildReviewEmbed(
        requestId, panel.name, submitter, fieldsData,
        status, interaction.user, reason,
    );

    if (interaction.message) {
        await interaction.message.edit({ embeds: [updatedEmbed], components: [] });
    }

    // DM the submitter
    try {
        const dmEmbed = new EmbedBuilder()
            .setTitle(`${panel.name} — Request #${requestId} ${statusLabel}`)
            .setColor(status === 'approved' ? Colors.Approved : Colors.Denied)
            .setDescription(`Your request has been **${status}** by ${interaction.user}.`)
            .setTimestamp();

        if (reason) {
            dmEmbed.addFields({ name: 'Reason', value: reason });
        }

        await submitter.send({ embeds: [dmEmbed] });
    } catch {
        // User has DMs disabled
    }

    // Log to log channel
    if (panel.log_channel_id) {
        const logChannel = interaction.guild?.channels.cache.get(panel.log_channel_id) as TextChannel | undefined;
        if (logChannel) {
            const logEmbed = buildLogEmbed(requestId, panel.name, submitter, interaction.user, status, fieldsData, reason);
            await logChannel.send({ embeds: [logEmbed] });
        }
    }

    // Send confirmation in the ticket channel
    const confirmEmbed = new EmbedBuilder()
        .setDescription(`Request #${requestId} has been **${status}** by ${interaction.user}.${reason ? `\n**Reason:** ${reason}` : ''}`)
        .setColor(status === 'approved' ? Colors.Approved : Colors.Denied)
        .setTimestamp();

    await interaction.reply({ embeds: [confirmEmbed] });
}

async function handleTicketClose(interaction: ButtonInteraction, requestId: number): Promise<void> {
    const request = getRequestById(requestId);
    if (!request) {
        await interaction.reply({ content: 'This request no longer exists.', ephemeral: true });
        return;
    }

    const channel = interaction.channel;
    if (!channel) return;

    if (request.status === 'pending') {
        await interaction.reply({
            content: 'Please **approve** or **deny** this request before closing the ticket.',
            ephemeral: true,
        });
        return;
    }

    await interaction.reply({ content: 'This ticket will be deleted in 5 seconds...' });

    setTimeout(async () => {
        try {
            await channel.delete();
        } catch {
            // Channel may already be deleted
        }
    }, 5000);
}
