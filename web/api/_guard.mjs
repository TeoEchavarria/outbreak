// Puerta anti-bots comun: Vercel BotID (clasificacion de trafico) + comprobaciones propias en cada ruta.
import { checkBotId } from 'botid/server';

/** Devuelve true si la peticion puede continuar; si es un bot responde 403 y devuelve false. */
export async function botGate(req, res) {
  try {
    const v = await checkBotId({ advancedOptions: { headers: req.headers } });
    if (v.isBot && !v.isVerifiedBot) { res.status(403).json({ error: 'bot' }); return false; }
  } catch {
    // BotID no disponible (p. ej. en local): se continua; el resto de defensas siguen activas
  }
  return true;
}
