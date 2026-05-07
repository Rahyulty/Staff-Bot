import { ModalSubmitInteraction, TextChannel } from 'discord.js';
import { getPanelById, getPanelFields, createRequest, updateRequestReviewMessage } from '../database/db';
import { buildReviewEmbed, buildReviewButtons } from '../utils/embeds';

export async function handleModalSubmit(interaction: ModalSubmitInteraction): Promise<void> {
    const panelId = parseInt(interaction.customId.split(':')[1]);
    const panel = getPanelById(panelId);

    if (!panel) {
        await interaction.reply({ content: 'This request panel no longer exists.', ephemeral: true });
        return;
    }

    const fields = getPanelFields(panelId);
    const fieldsData: Record<string, string> = {};

    for (const field of fields) {
        const value = interaction.fields.getTextInputValue(`field_${field.id}`);
        fieldsData[field.label] = value;
    }

    const request = createRequest({
        panel_id: panelId,
        user_id: interaction.user.id,
        fields_data: JSON.stringify(fieldsData),
    });

    const reviewChannel = interaction.guild?.channels.cache.get(panel.review_channel_id) as TextChannel | undefined;
    if (!reviewChannel) {
        await interaction.reply({ content: 'The review channel for this panel could not be found. Please contact an admin.', ephemeral: true });
        return;
    }

    const embed = buildReviewEmbed(request.id, panel.name, interaction.user, fieldsData);
    const buttons = buildReviewButtons(request.id);

    const reviewMessage = await reviewChannel.send({ embeds: [embed], components: [buttons] });
    updateRequestReviewMessage(request.id, reviewMessage.id);

    await interaction.reply({
        content: `Your **${panel.name}** request has been submitted successfully! (Request #${request.id})`,
        ephemeral: true,
    });
}
