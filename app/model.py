# app/model.py
from transformers import AutoTokenizer, AutoModelForCausalLM
import torch
import logging
from typing import Optional

logger = logging.getLogger(__name__)
MODEL_NAME = "Qwen/Qwen3-0.6B"  

# singleton
_model_instance = None

def _choose_device():
    if torch.cuda.is_available():
        return "cuda"
    if getattr(torch.backends, "mps", None) is not None and torch.backends.mps.is_available():
        return "mps"
    return "cpu"

class QwenModel:
    def __init__(self):
        self.device = _choose_device()
        self.dtype = torch.float16 if self.device == "cuda" else torch.float32
        logger.info(f"Loading model {MODEL_NAME} on device={self.device} dtype={self.dtype}")

        # tokenizer
        self.tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME, use_fast=True)

        # model
        self.model = AutoModelForCausalLM.from_pretrained(
            MODEL_NAME,
            torch_dtype=self.dtype,
            device_map=None,
            low_cpu_mem_usage=True,
            trust_remote_code=False
        )

        try:
            self.model.to(self.device)
        except Exception as e:
            logger.error("Could not move model to device, falling back to cpu: %s", e)
            self.device = "cpu"
            self.model.to("cpu")

        logger.info("Model loaded.")

    def get_model_info(self):
        return {"name": MODEL_NAME, "device": self.device}

    def generate_response(self, messages: list,
                          max_new_tokens: int = 2000,
                          temperature: float = 0.7,
                          top_p: float = 0.9) -> str:

        # System message for beginning
        if not messages or messages[0]["role"] != "system":
            system_message = {"role": "system", "content": "You are a helpful AI assistant. Your name is Noodle. If USER tells you their name, you always refer to them by that name. Always reply in English. Be direct and clear. Remember the context of the conversation. Always remember past converstations but be careful with User and Assistant roles. You are NOT the USER."}
            messages = [system_message] + messages

        text = self.tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
        inputs = self.tokenizer(text, return_tensors="pt").to(self.device)

        output_ids = self.model.generate(
            **inputs,
            max_new_tokens=max_new_tokens,
            temperature=temperature,
            top_p=top_p,
            do_sample=True,
            eos_token_id=self.tokenizer.eos_token_id,
            pad_token_id=self.tokenizer.pad_token_id,
        )

        decoded = self.tokenizer.decode(output_ids[0], skip_special_tokens=True).strip()
        
      
        input_text = self.tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
        if input_text in decoded:
            response = decoded[len(input_text):].strip()
        else:
            response = decoded
        
       
        system_msg = "You are a helpful AI assistant. Your name is Noodle. If USER tells you their name, you always refer to them by that name. Always reply in English. Be direct and clear. Remember the context of the conversation. Always remember past converstations but be careful with User and Assistant roles. You are NOT the USER."
        if response.strip() == system_msg.strip():
        #    Default response
            return "I apologize, but I seem to have had trouble processing your request. Could you please try asking again?"
        
        # Clean up part here
      
        if response.startswith("assistant\n"):
            response = response[10:].strip()
        elif response.startswith("assistant"):
            response = response[8:].strip()
            
      
        if "<think>" in response:
            # Find the end of thinking tag
            think_start = response.find("<think>")
            think_end = response.find("</think>", think_start)
            if think_end != -1:
                response = response[think_end + 8:].strip()
            else:
               
                response = response[:think_start].strip()
        
        
        if response.startswith("system\n"):
            response = response[7:].strip()
        
        
        if response.startswith("user\n"):
            response = response[5:].strip()
        
       
        if "\nuser\n" in response:
            response = response.split("\nuser\n")[0].strip()
        if "\nassistant\n" in response:
            response = response.split("\nassistant\n")[-1].strip()
        
        return response

def get_model() -> Optional[QwenModel]:
    global _model_instance
    if _model_instance is None:
        _model_instance = QwenModel()
    return _model_instance
