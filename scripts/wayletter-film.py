"""The WayLetter recording at full size, without its first 26 seconds (they show an account being set up).
blender -b --factory-startup -P scripts/wayletter-film.py -- <recording.mp4> <out.mp4> [crf]"""
import bpy, sys
src, out, *more = sys.argv[sys.argv.index("--") + 1:]
s = bpy.context.scene; e = s.sequence_editor_create(); strips = e.strips
clip = strips.new_movie("film", src, 1, 1); fps = clip.fps; print("SOURCE", clip.elements[0].orig_width, clip.elements[0].orig_height, fps, clip.frame_duration)
cut = round(26 * fps); r = s.render; r.fps = round(fps); r.fps_base = round(fps) / fps
s.frame_start = cut + 1; s.frame_end = min(clip.frame_duration, cut + round(153.5 * fps)); r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, 100
s.view_settings.view_transform = "Standard"; s.sequencer_colorspace_settings.name = "sRGB"; r.use_stamp = False
if hasattr(r.image_settings, "media_type"): r.image_settings.media_type = "VIDEO"
r.image_settings.file_format = "FFMPEG"; f = r.ffmpeg; f.format = "MPEG4"; f.codec = "H264"; f.constant_rate_factor = "CUSTOM"; f.custom_constant_rate_factor = int(more[0]) if more else 30; f.ffmpeg_preset = "BEST"; f.gopsize = 60; f.audio_codec = "NONE"
r.use_file_extension = False; r.filepath = out; bpy.ops.render.render(animation=True); print("DONE", out)
