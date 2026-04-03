const express = require('express');
const app = express();

app.get('/', (req, res) => res.send('Bot is alive!'));
app.listen(3000, () => console.log('Web server running'));

require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ],
});

const PREFIX = process.env.PREFIX || '!';

const bannedWords = [
    // English Bad Words
    'fuck', 'shit', 'bitch', 'asshole', 'dick', 'pussy', 'cunt', 'slut', 'whore', 'bastard', 'motherfucker', 
    'crap', 'bullshit', 'faggot', 'nigger', 'nigga', 'retard', 'twat', 'wanker',
    // Roman Urdu Bad Words
    'bc','bsdk','Dalla','kanjar','chutiya','dalla', 'mc', 'bhenchod', 'madarchod', 'chutiya', 'gandu', 'bhosdike', 'bhosadi', 'harami', 'kutta', 
    'kaminey','wtf','ghand','lpc','LPC', 'lodu', 'randi', 'tatte', 'gaand', 'lulla', 'bhadwa', 'chut', 'chooth', 'lun', 'lund'
];
const userMessages = new Map();

client.once('clientReady', () => {
    console.log(`${client.user.tag} is online!`);
});

client.on('messageCreate', async (message) => {
    // Ignore updates from other bots to prevent loops
    if (message.author.bot) return;

    // 1. Word Filter
    const msgContent = message.content.toLowerCase();
    let hasBannedWord = false;
    for (const word of bannedWords) {
        // Using regex \b (word boundary) to prevent false positives like "abc" triggering "bc", or "lunch" triggering "lun".
        const regex = new RegExp(`\\b${word}\\b`, 'i');
        if (regex.test(msgContent)) {
            hasBannedWord = true;
            try {
                await message.delete();
                await message.channel.send(`${message.author}, that word is not allowed!`);
            } catch (err) {
                console.error("Failed to delete message or send warning.", err);
            }
            break;
        }
    }
    if (hasBannedWord) return;

    // 1.5 Funny Auto-Response
    if (/\bgay\b/.test(msgContent)) {
        try {
            await message.reply("yes we know you are gay");
        } catch (err) {
            console.error("Failed to send reply.", err);
        }
    }

    // 2. Spam Detection
    const now = Date.now();
    const userId = message.author.id;
    const cooldown = 5000; // 5 seconds
    const maxMessages = 5; // Max 5 messages in 5 seconds

    if (!userMessages.has(userId)) {
        userMessages.set(userId, []);
    }

    const timestamps = userMessages.get(userId);
    timestamps.push(now);

    const filtered = timestamps.filter(time => now - time < cooldown);
    userMessages.set(userId, filtered);

    if (filtered.length > maxMessages) {
        try {
            await message.delete();
            await message.channel.send(`${message.author}, please stop spamming!`);
        } catch (err) {
            console.error("Failed to handle spam.", err);
        }
        return;
    }

    // 3. Command Handling
    if (!message.content.startsWith(PREFIX)) return;

    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // Kick Command
    if (command === 'kick') {
        if (!message.member.permissions.has('KickMembers')) 
            return message.reply("You don't have permission to kick members.");

        const member = message.mentions.members.first();
        if (!member) return message.reply("Please mention a member to kick.");
        if (!member.kickable) return message.reply("I cannot kick this user.");

        const reason = args.slice(1).join(' ') || 'No reason provided';
        try {
            await member.kick(reason);
            message.channel.send(`${member.user.tag} has been kicked. Reason: ${reason}`);
        } catch (error) {
            console.error(error);
            message.reply("There was an error kicking the member.");
        }
    }

    // Ban Command
    if (command === 'ban') {
        if (!message.member.permissions.has('BanMembers')) 
            return message.reply("You don't have permission to ban members.");

        const member = message.mentions.members.first();
        if (!member) return message.reply("Please mention a member to ban.");
        if (!member.bannable) return message.reply("I cannot ban this user.");

        const reason = args.slice(1).join(' ') || 'No reason provided';
        try {
            await member.ban({ reason });
            message.channel.send(`${member.user.tag} has been banned. Reason: ${reason}`);
        } catch (error) {
            console.error(error);
            message.reply("There was an error banning the member.");
        }
    }
});

client.login(process.env.TOKEN);