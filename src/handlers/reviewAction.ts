import {
    ButtonInteraction,
    ModalSubmitInteraction,
    ModalBuilder,
    ActionRowBuilder,
    TextInputBuilder,
    TextInputStyle,
    TextChannel,
    ChannelType,
    PermissionFlagsBits,
    GuildMember,
    EmbedBuilder,
} from 'discord.js';
import {
    getRequestById,
    getPanelById,
    updateRequestStatus,
    updateRequestTicketChannel,
} from '../database/db';
import { buildReviewEmbed, buildTicketButtons, buildLogEmbed, Colors } from '../utils/embeds';

export async function handleReviewAction(interaction: ButtonInteraction | ModalSubmitInteraction): Promise<void> {
    // Handle modal submissions for approve/deny reasons
    if (interaction.isModalSubmit()) {
        return handleReasonModal(interaction);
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

    if (action === 'approve') {
        const modal = new ModalBuilder()
            .setCustomId(`approve_reason:${requestId}`)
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

    if (action === 'deny') {
        const modal = new ModalBuilder()
            .setCustomId(`deny_reason:${requestId}`)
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

    if (action === 'ticket') {
        await handleOpenTicket(button, requestId);
        return;
    }
}

async function handleReasonModal(interaction: ModalSubmitInteraction): Promise<void> {
    const [action, requestIdStr] = interaction.customId.split(':');
    const requestId = parseInt(requestIdStr);
    const status = action === 'approve_reason' ? 'approved' : 'denied';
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

    // Update the review embed
    const updatedEmbed = buildReviewEmbed(
        requestId, panel.name, submitter, fieldsData,
        status, interaction.user, reason,
    );

    if (interaction.message) {
        await interaction.message.edit({ embeds: [updatedEmbed], components: [] });
    }

    // DM the submitter
    try {
        const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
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

    const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
    await interaction.reply({ content: `Request #${requestId} has been **${status}**.`, ephemeral: true });
}

async function handleOpenTicket(interaction: ButtonInteraction, requestId: number): Promise<void> {
    await interaction.deferReply({ ephemeral: true });

    const request = getRequestById(requestId);
    if (!request) {
        await interaction.editReply({ content: 'This request no longer exists.' });
        return;
    }

    if (request.ticket_channel_id) {
        await interaction.editReply({ content: `A ticket already exists for this request: <#${request.ticket_channel_id}>` });
        return;
    }

    const panel = getPanelById(request.panel_id);
    if (!panel) {
        await interaction.editReply({ content: 'The panel for this request no longer exists.' });
        return;
    }

    const guild = interaction.guild!;
    const submitter = await guild.members.fetch(request.user_id).catch(() => null);

    const ticketChannel = await guild.channels.create({
        name: `ticket-${requestId}`,
        type: ChannelType.GuildText,
        parent: panel.ticket_category_id,
        permissionOverwrites: [
            {
                id: guild.id,
                deny: [PermissionFlagsBits.ViewChannel],
            },
            {
                id: interaction.user.id,
                allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
            },
            ...(submitter ? [{
                id: submitter.id,
                allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
            }] : []),
            {
                id: panel.allowed_role_id,
                allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
            },
        ],
    });

    updateRequestTicketChannel(requestId, ticketChannel.id);

    const fieldsData = JSON.parse(request.fields_data) as Record<string, string>;
    const submitterUser = await interaction.client.users.fetch(request.user_id);

    const embed = buildReviewEmbed(requestId, panel.name, submitterUser, fieldsData, 'ticket_opened');
    const buttons = buildTicketButtons(requestId);

    await ticketChannel.send({ embeds: [embed], components: [buttons] });
    await ticketChannel.send({ content: `${submitterUser}, a ticket has been opened for your request by ${interaction.user}. Please provide any additional information needed.` });

    // Update the review message to show ticket was opened
    const reviewUpdatedEmbed = buildReviewEmbed(requestId, panel.name, submitterUser, fieldsData, 'ticket_opened', interaction.user);
    if (interaction.message) {
        await interaction.message.edit({ embeds: [reviewUpdatedEmbed], components: [] });
    }

    await interaction.editReply({ content: `Ticket created: ${ticketChannel}` });
}
