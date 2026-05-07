import { ChatInputCommandInteraction, TextChannel, GuildMember } from 'discord.js';
import { createPanel, getPanelFields, updatePanelMessageId } from '../database/db';
import { buildPanelEmbed, buildPanelButton } from '../utils/embeds';
import { isAdmin } from '../utils/permissions';

export async function handleSetupRequest(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!isAdmin(interaction.member as GuildMember)) {
        await interaction.reply({ content: 'You need Administrator permissions to use this command.', ephemeral: true });
        return;
    }

    const name = interaction.options.getString('name', true);
    const requestChannel = interaction.options.getChannel('request-channel', true) as TextChannel;
    const reviewChannel = interaction.options.getChannel('review-channel', true) as TextChannel;
    const allowedRole = interaction.options.getRole('allowed-role', true);
    const ticketCategory = interaction.options.getChannel('ticket-category', true);
    const logChannel = interaction.options.getChannel('log-channel', false) as TextChannel | null;

    const panel = createPanel({
        name,
        request_channel_id: requestChannel.id,
        review_channel_id: reviewChannel.id,
        log_channel_id: logChannel?.id,
        allowed_role_id: allowedRole.id,
        ticket_category_id: ticketCategory.id,
    });

    const fields = getPanelFields(panel.id);
    const embed = buildPanelEmbed(panel, fields);
    const button = buildPanelButton(panel.id);

    const message = await requestChannel.send({ embeds: [embed], components: [button] });
    updatePanelMessageId(panel.id, message.id);

    await interaction.reply({
        content: `Panel **${name}** created successfully!\n\n` +
            `**Request Channel:** ${requestChannel}\n` +
            `**Review Channel:** ${reviewChannel}\n` +
            `**Allowed Role:** ${allowedRole}\n` +
            `**Ticket Category:** ${ticketCategory}\n` +
            (logChannel ? `**Log Channel:** ${logChannel}\n` : '') +
            `\nUse \`/edit-panel add-field\` to add form fields to this panel.`,
        ephemeral: true,
    });
}
