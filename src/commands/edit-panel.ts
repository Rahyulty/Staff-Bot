import { ChatInputCommandInteraction, TextChannel, GuildMember } from 'discord.js';
import {
    getPanelByName,
    addPanelField,
    removePanelField,
    updatePanelRole,
    updatePanelReviewChannel,
    getPanelFields,
    updatePanelMessageId,
} from '../database/db';
import { buildPanelEmbed, buildPanelButton } from '../utils/embeds';
import { isAdmin } from '../utils/permissions';

export async function handleEditPanel(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!isAdmin(interaction.member as GuildMember)) {
        await interaction.reply({ content: 'You need Administrator permissions to use this command.', ephemeral: true });
        return;
    }

    const subcommand = interaction.options.getSubcommand();
    const panelName = interaction.options.getString('panel', true);
    const panel = getPanelByName(panelName);

    if (!panel) {
        await interaction.reply({ content: `No panel found with the name **${panelName}**.`, ephemeral: true });
        return;
    }

    switch (subcommand) {
        case 'add-field': {
            const label = interaction.options.getString('label', true);
            const style = interaction.options.getString('style', true) as 'short' | 'paragraph';
            const required = interaction.options.getBoolean('required', true);
            const placeholder = interaction.options.getString('placeholder', false);

            try {
                addPanelField({
                    panel_id: panel.id,
                    label,
                    style,
                    required,
                    placeholder: placeholder ?? undefined,
                });
            } catch (err: any) {
                await interaction.reply({ content: err.message, ephemeral: true });
                return;
            }

            await refreshPanelMessage(interaction, panel.id);
            await interaction.reply({ content: `Field **${label}** added to panel **${panelName}**.`, ephemeral: true });
            break;
        }

        case 'remove-field': {
            const label = interaction.options.getString('label', true);
            const removed = removePanelField(panel.id, label);
            if (!removed) {
                await interaction.reply({ content: `No field with label **${label}** found on panel **${panelName}**.`, ephemeral: true });
                return;
            }
            await refreshPanelMessage(interaction, panel.id);
            await interaction.reply({ content: `Field **${label}** removed from panel **${panelName}**.`, ephemeral: true });
            break;
        }

        case 'set-role': {
            const role = interaction.options.getRole('role', true);
            updatePanelRole(panel.id, role.id);
            await interaction.reply({ content: `Allowed role for **${panelName}** updated to ${role}.`, ephemeral: true });
            break;
        }

        case 'set-review-channel': {
            const channel = interaction.options.getChannel('channel', true) as TextChannel;
            updatePanelReviewChannel(panel.id, channel.id);
            await interaction.reply({ content: `Review channel for **${panelName}** updated to ${channel}.`, ephemeral: true });
            break;
        }

        case 'refresh': {
            await refreshPanelMessage(interaction, panel.id);
            await interaction.reply({ content: `Panel **${panelName}** embed refreshed.`, ephemeral: true });
            break;
        }
    }
}

async function refreshPanelMessage(interaction: ChatInputCommandInteraction, panelId: number): Promise<void> {
    const { getPanelById } = await import('../database/db');
    const panel = getPanelById(panelId);
    if (!panel) return;

    const fields = getPanelFields(panelId);
    const embed = buildPanelEmbed(panel, fields);
    const button = buildPanelButton(panelId);

    const channel = interaction.guild?.channels.cache.get(panel.request_channel_id) as TextChannel | undefined;
    if (!channel) return;

    if (panel.message_id) {
        try {
            const msg = await channel.messages.fetch(panel.message_id);
            await msg.edit({ embeds: [embed], components: [button] });
            return;
        } catch {
            // Message was deleted, send a new one
        }
    }

    const message = await channel.send({ embeds: [embed], components: [button] });
    updatePanelMessageId(panelId, message.id);
}
