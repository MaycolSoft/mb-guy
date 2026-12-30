import { Schema, type, MapSchema } from "@colyseus/schema";
import type { SkinId } from "./skins.js";
import type { Mode, Power } from "./arena.js";
export class Runner extends Schema {
  @type("boolean") bot = false;
  @type("uint8") team = 0;
  @type("boolean") out = false;
  @type("boolean") flag = false;
  @type("uint32") hit = 0;
  @type("uint32") cast = 0;
  @type("string") power: Power | "" = "";
  @type("uint32") readyAt = 0;
  @type("string") skinId: SkinId = "brisa";
  @type("uint32") jumps = 0;
  @type("string") name = "";
  @type("float32") x = 0;
  @type("float32") y = 0;
  @type("float32") z = 0;
  @type("float32") yaw = 0;
  @type("boolean") diving = false;
  @type("boolean") grounded = false;
  @type("uint8") place = 0;
  @type("uint32") finishTick = 0;
  @type("boolean") finish = false;
  @type("uint32") respawn = 0;
  @type("uint32") ack = 0;
  @type("boolean") stunned = false;
  // Pasos desde el impacto (positivos) o desde el inicio de la voltereta (negativos).
  @type("int8") landing = 0;
}
import type { MapId } from "./maps/pasarela.js";
export class Race extends Schema {
  @type("string") mode: Mode = "free";
  @type("string") phase = "free";
  @type("uint8") track = 0;
  @type("string") host = "";
  @type("uint32") roundId = 0;
  @type("uint16") seconds = 0;
  /** Aspectos de los bots, para precargarlos en el lobby. */
  @type("string") botSkins = "";
  @type("string") outcome = "";
  @type("uint8") target = 0;
  @type("string") mapId: MapId = "pasarela";
  @type({ map: "uint32" }) drops = new MapSchema<number>();
  @type({ map: "uint32" }) boxes = new MapSchema<number>();
  @type("string") code = "";
  @type("uint32") tick = 0;
  @type({ map: Runner }) departed = new MapSchema<Runner>();
  @type({ map: Runner }) players = new MapSchema<Runner>();
}
