from io import BytesIO

import av


def recording(seconds: float, extension: str = "webm") -> bytes:
    """A silent recording like the ones browsers make."""
    codec, options = {
        "webm": ("libopus", {"live": "1"}),  # leaves the length out of the header
        "mp4": ("aac", {"movflags": "frag_keyframe+empty_moov"}),
    }[extension]
    file = BytesIO()
    with av.open(file, "w", format=extension, options=options) as container:
        stream = container.add_stream(codec, rate=48_000, layout="mono")
        remaining = round(seconds * 48_000)
        pts = 0
        while remaining:
            frame = av.AudioFrame(format="s16", layout="mono", samples=min(remaining, 4800))
            for plane in frame.planes:
                plane.update(bytes(plane.buffer_size))
            frame.sample_rate = 48_000
            frame.pts = pts
            pts += frame.samples
            remaining -= frame.samples
            container.mux(stream.encode(frame))
        container.mux(stream.encode(None))
    return file.getvalue()
