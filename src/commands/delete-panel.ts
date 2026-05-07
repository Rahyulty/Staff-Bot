import { ChatInputCommandInteraction, TextChannel, GuildMember } from 'discord.js';
import { getPanelByName, deletePanel } from '../database/db';
import { isAdmin } from '../utils/permissions';

export async function handleDeletePanel(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!isAdmin(interaction.member as GuildMember)) {
        await interaction.reply({ content: 'You need Administrator permissions to use this command.', ephemeral: true });
        return;
    }

    const panelName = interaction.options.getString('panel', true);
    const panel = getPanelByName(panelName);

    if (!panel) {
        await interaction.reply({ content: `No panel found with the name **${panelName}**.`, ephemeral: true });
        return;
    }

    if (panel.message_id) {
        try {
            const channel = interaction.guild?.channels.cache.get(panel.request_channel_id) as TextChannel | undefined;
            if (channel) {
                const msg = await channel.messages.fetch(panel.message_id);
                await msg.delete();
            }
        } catch {
            // Message already deleted
        }
    }

    deletePanel(panel.id);
    await interaction.reply({ content: `Panel **${panelName}** has been deleted.`, ephemeral: true });
}
