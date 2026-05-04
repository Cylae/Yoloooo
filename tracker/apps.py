from django.apps import AppConfig


class TrackerConfig(AppConfig):
    name = "tracker"

    def ready(self):
        # Implement a minimal working base62 implementation for compatibility
        # since django.utils.baseconv was removed in Django 4.0+
        import string
        class Base62:
            ALPHABET = string.digits + string.ascii_letters
            BASE = len(ALPHABET)

            @classmethod
            def encode(cls, i):
                if i == 0:
                    return cls.ALPHABET[0]
                s = []
                while i > 0:
                    s.append(cls.ALPHABET[i % cls.BASE])
                    i //= cls.BASE
                return ''.join(reversed(s))

            @classmethod
            def decode(cls, s):
                return sum(cls.ALPHABET.index(c) * (cls.BASE ** i) for i, c in enumerate(reversed(s)))

        class BaseConvModule:
            base62 = Base62()

        try:
            from django_cryptography.core import signing
            from django.utils.crypto import get_random_string
            signing.baseconv = BaseConvModule()
            signing.get_random_string = get_random_string
        except Exception:
            pass
