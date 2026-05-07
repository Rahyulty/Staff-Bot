import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, User } from 'discord.js';
import { Panel, PanelField } from '../database/db';

export const Colors = {
    Pending: 0x3498db,
    Approved: 0x2ecc71,
    Denied: 0xe74c3c,
    TicketOpened: 0xf1c40f,
    Info: 0x9b59b6,
} as const;

export function buildPanelEmbed(panel: Panel, fields: PanelField[]): EmbedBuilder {
    const fieldList = fields.length > 0
        ? fields.map((f, i) => `\`${i + 1}.\` **${f.label}** (${f.style}${f.required ? ', required' : ', optional'})`).join('\n')
        : '*No fields configured yet. Use `/edit-panel add-field` to add form fields.*';

    return new EmbedBuilder()
        .setTitle(panel.name)
        .setDescription(`Click the button below to submit a request.\n\n**Form Fields:**\n${fieldList}`)
        .setColor(Colors.Info)
        .setFooter({ text: `Panel ID: ${panel.id}` })
        .setTimestamp();
}

export function buildPanelButton(panelId: number): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
            .setCustomId(`submit_request:${panelId}`)
            .setLabel('Submit Request')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('📝')
    );
}

export function buildReviewEmbed(
    requestId: number,
    panelName: string,
    submitter: User,
    fieldsData: Record<string, string>,
    status: 'pending' | 'approved' | 'denied' | 'ticket_opened' = 'pending',
    reviewer?: User,
    reason?: string | null,
): EmbedBuilder {
    const color = status === 'approved' ? Colors.Approved
        : status === 'denied' ? Colors.Denied
        : status === 'ticket_opened' ? Colors.TicketOpened
        : Colors.Pending;

    const statusLabel = status === 'ticket_opened' ? 'Ticket Opened' : status.charAt(0).toUpperCase() + status.slice(1);

    const embed = new EmbedBuilder()
        .setTitle(`${panelName} — Request #${requestId}`)
        .setColor(color)
        .setAuthor({ name: submitter.tag, iconURL: submitter.displayAvatarURL() })
        .setFooter({ text: `Request ID: ${requestId} | Status: ${statusLabel}` })
        .setTimestamp();

    for (const [label, value] of Object.entries(fieldsData)) {
        embed.addFields({ name: label, value: value || '*No response*', inline: false });
    }

    if (reviewer) {
        embed.addFields({ name: `${statusLabel} by`, value: `${reviewer}`, inline: true });
    }
    if (reason) {
        embed.addFields({ name: 'Reason', value: reason, inline: true });
    }

    return embed;
}

export function buildReviewButtons(requestId: number): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
            .setCustomId(`approve:${requestId}`)
            .setLabel('Approve')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId(`deny:${requestId}`)
            .setLabel('Deny')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId(`ticket:${requestId}`)
            .setLabel('Open Ticket')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🎫'),
    );
}

export function buildTicketButtons(requestId: number): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
            .setCustomId(`ticket_approve:${requestId}`)
            .setLabel('Approve')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId(`ticket_deny:${requestId}`)
            .setLabel('Deny')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId(`ticket_close:${requestId}`)
            .setLabel('Close Ticket')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔒'),
    );
}

export function buildLogEmbed(
    requestId: number,
    panelName: string,
    submitter: User,
    reviewer: User,
    status: 'approved' | 'denied',
    fieldsData: Record<string, string>,
    reason: string | null,
): EmbedBuilder {
    const color = status === 'approved' ? Colors.Approved : Colors.Denied;
    const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

    const embed = new EmbedBuilder()
        .setTitle(`${panelName} — Request #${requestId} ${statusLabel}`)
        .setColor(color)
        .addFields(
            { name: 'Submitter', value: `${submitter}`, inline: true },
            { name: `${statusLabel} by`, value: `${reviewer}`, inline: true },
        )
        .setTimestamp();

    if (reason) {
        embed.addFields({ name: 'Reason', value: reason, inline: false });
    }

    for (const [label, value] of Object.entries(fieldsData)) {
        embed.addFields({ name: label, value: value || '*No response*', inline: false });
    }

    return embed;
}
