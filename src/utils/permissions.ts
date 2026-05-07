import { GuildMember, PermissionFlagsBits } from 'discord.js';

export function isAdmin(member: GuildMember): boolean {
    return member.permissions.has(PermissionFlagsBits.Administrator);
}

export function hasRole(member: GuildMember, roleId: string): boolean {
    return member.roles.cache.has(roleId);
}
