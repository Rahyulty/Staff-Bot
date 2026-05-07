import { ChatInputCommandInteraction, EmbedBuilder, GuildMember } from 'discord.js';
import { getAllPanels, countPanelFields } from '../database/db';
import { isAdmin } from '../utils/permissions';
import { Colors } from '../utils/embeds';

export async function handleListPanels(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!isAdmin(interaction.member as GuildMember)) {
        await interaction.reply({ content: 'You need Administrator permissions to use this command.', ephemeral: true });
        return;
    }

    const panels = getAllPanels();

    if (panels.length === 0) {
        await interaction.reply({ content: 'No panels configured yet. Use `/setup-request` to create one.', ephemeral: true });
        return;
    }

    const embed = new EmbedBuilder()
        .setTitle('Configured Request Panels')
        .setColor(Colors.Info)
        .setTimestamp();

    for (const panel of panels) {
        const fieldCount = countPanelFields(panel.id);
        embed.addFields({
            name: `${panel.name} (ID: ${panel.id})`,
            value:
                `**Request Channel:** <#${panel.request_channel_id}>\n` +
                `**Review Channel:** <#${panel.review_channel_id}>\n` +
                `**Allowed Role:** <@&${panel.allowed_role_id}>\n` +
                `**Ticket Category:** <#${panel.ticket_category_id}>\n` +
                (panel.log_channel_id ? `**Log Channel:** <#${panel.log_channel_id}>\n` : '') +
                `**Form Fields:** ${fieldCount}/5`,
            inline: false,
        });
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
}
