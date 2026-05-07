import {
    ButtonInteraction,
    ModalBuilder,
    ActionRowBuilder,
    TextInputBuilder,
    TextInputStyle,
    GuildMember,
} from 'discord.js';
import { getPanelById, getPanelFields } from '../database/db';
import { hasRole } from '../utils/permissions';

export async function handleButtonSubmit(interaction: ButtonInteraction): Promise<void> {
    const panelId = parseInt(interaction.customId.split(':')[1]);
    const panel = getPanelById(panelId);

    if (!panel) {
        await interaction.reply({ content: 'This request panel no longer exists.', ephemeral: true });
        return;
    }

    const member = interaction.member as GuildMember;
    if (!hasRole(member, panel.allowed_role_id)) {
        await interaction.reply({
            content: `You need the <@&${panel.allowed_role_id}> role to submit this request.`,
            ephemeral: true,
        });
        return;
    }

    const fields = getPanelFields(panelId);
    if (fields.length === 0) {
        await interaction.reply({
            content: 'This panel has no form fields configured yet. An admin needs to add fields using `/edit-panel add-field`.',
            ephemeral: true,
        });
        return;
    }

    const modal = new ModalBuilder()
        .setCustomId(`request_modal:${panelId}`)
        .setTitle(panel.name);

    for (const field of fields) {
        const input = new TextInputBuilder()
            .setCustomId(`field_${field.id}`)
            .setLabel(field.label)
            .setStyle(field.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
            .setRequired(field.required === 1);

        if (field.placeholder) {
            input.setPlaceholder(field.placeholder);
        }

        modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
    }

    await interaction.showModal(modal);
}
