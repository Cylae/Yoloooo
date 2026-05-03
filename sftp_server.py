import paramiko
import threading
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'tracker_project.settings')
django.setup()

from django.contrib.auth import authenticate

class DjangoSFTPServer(paramiko.SFTPServerInterface):
    pass

class Server(paramiko.ServerInterface):
    def check_auth_password(self, username, password):
        user = authenticate(username=username, password=password)
        if user and (user.is_superuser or user.user_class == 'ADMIN'):
            return paramiko.AUTH_SUCCESSFUL
        return paramiko.AUTH_FAILED

    def check_channel_request(self, kind, chanid):
        if kind == 'session':
            return paramiko.OPEN_SUCCEEDED
        return paramiko.OPEN_FAILED_ADMINISTRATIVELY_PROHIBITED

def start_server():
    host_key = paramiko.RSAKey.generate(2048)
    try:
        import socket
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind(('127.0.0.1', 2222))
        sock.listen(100)
        print("Listening for sftp connection on port 2222")
        client, addr = sock.accept()
    except Exception as e:
        print(f"Failed to listen: {e}")
        return

    try:
        t = paramiko.Transport(client)
        t.add_server_key(host_key)
        server = Server()
        try:
            t.start_server(server=server)
        except paramiko.SSHException:
            print("SSH negotiation failed.")
            return

        chan = t.accept(20)
        if chan is None:
            print("No channel.")
            return
        print("Authenticated!")

        server.event.wait(10)
        t.close()

    except Exception as e:
        print(f"Caught exception: {e}")
        try:
            t.close()
        except:
            pass

if __name__ == '__main__':
    start_server()
