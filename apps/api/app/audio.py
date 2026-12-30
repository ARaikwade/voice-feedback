from io import BytesIO

import av

# What browsers record: WebM, or MP4 on Apple devices. The values are file extensions,
# which are also the names of the FFmpeg formats that read them.
AUDIO_TYPES = {"audio/webm": "webm", "audio/mp4": "mp4"}


class InvalidAudioError(Exception):
    """The data is not an audio recording in the expected format."""


def audio_duration(data: bytes, extension: str) -> float:
    """Length in seconds, from the audio packets.

    The file header is not used: browsers leave the length out of WebM files, and a
    sender could put any value there.
    """
    start = end = None
    try:
        # Naming the format stops FFmpeg from trying others, such as playlists.
        with av.open(BytesIO(data), format=extension) as container:
            if len(container.streams) != 1 or not container.streams.audio:
                raise InvalidAudioError("Expected exactly one audio track")
            for packet in container.demux(container.streams.audio[0]):
                if packet.pts is None:  # the empty packet that ends the stream
                    continue
                packet_start = float(packet.pts * packet.time_base)
                packet_end = packet_start + float((packet.duration or 0) * packet.time_base)
                start = packet_start if start is None else min(start, packet_start)
                end = packet_end if end is None else max(end, packet_end)
    except av.FFmpegError as exc:
        raise InvalidAudioError(str(exc)) from exc
    if start is None or end is None or end <= start:
        raise InvalidAudioError("No audio in the file")
    return end - start
