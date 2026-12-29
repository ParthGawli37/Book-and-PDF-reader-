"""Makes tiny-voice.onnx: a stand-in for the 92 MB storyteller voice.

It has the same inputs and outputs, and hums for every sound and stays silent
for every mark or space, so the tests can run the real voice code quickly.
"""
import os
import numpy as np
from onnx import TensorProto as T, checker, helper as h, numpy_helper as nh, save

HUM = 600  # sound samples for each token
const = lambda name, value, kind: nh.from_array(np.array(value, dtype=kind), name)
graph = h.make_graph(
    [
        h.make_node("Greater", ["input_ids", "marks"], ["is_sound"]),
        h.make_node("Cast", ["is_sound"], ["loud"], to=T.FLOAT),
        h.make_node("Mul", ["loud", "level"], ["level_each"]),
        h.make_node("Unsqueeze", ["level_each", "last"], ["column"]),
        h.make_node("Tile", ["column", "repeats"], ["blocks"]),
        h.make_node("Reshape", ["blocks", "flat"], ["waveform"]),
        h.make_node("Add", ["loud", "one"], ["two"]),
        h.make_node("Sub", ["two", "loud"], ["ones"]),
        h.make_node("Mul", ["ones", "speed"], ["durations"]),
    ],
    "tiny-voice",
    [
        h.make_tensor_value_info("input_ids", T.INT64, [1, "n"]),
        h.make_tensor_value_info("style", T.FLOAT, [1, 256]),
        h.make_tensor_value_info("speed", T.FLOAT, [1]),
    ],
    [
        h.make_tensor_value_info("waveform", T.FLOAT, [1, None]),
        h.make_tensor_value_info("durations", T.FLOAT, [1, "n"]),
    ],
    [const("marks", 16, np.int64), const("level", 0.05, np.float32), const("last", [2], np.int64),
     const("repeats", [1, 1, HUM], np.int64), const("flat", [1, -1], np.int64), const("one", 1, np.float32)],
)
model = h.make_model(graph, opset_imports=[h.make_opsetid("", 17)], ir_version=8)
checker.check_model(model)
save(model, os.path.join(os.path.dirname(__file__), "tiny-voice.onnx"))
