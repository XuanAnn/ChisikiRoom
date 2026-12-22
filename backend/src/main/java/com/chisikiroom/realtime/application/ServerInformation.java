package com.chisikiroom.realtime.application;

import java.net.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class ServerInformation {

    private final String publicIp;

    public ServerInformation(@Value("${CHISIKI_PUBLIC_IP:}") String publicIp) {
        this.publicIp = publicIp;
    }

    public record Info(String publicIp, List<String> localIps) {}

    public Info get() {
        Set<String> addresses = new TreeSet<>();
        try {
            for (NetworkInterface network : Collections.list(
                NetworkInterface.getNetworkInterfaces()
            )) {
                if (!network.isUp() || network.isLoopback() || network.isVirtual()) {
                    continue;
                }
                for (InetAddress address : Collections.list(network.getInetAddresses())) {
                    if (
                        address instanceof Inet4Address &&
                        !address.isLoopbackAddress() &&
                        !address.isLinkLocalAddress()
                    ) {
                        addresses.add(address.getHostAddress());
                    }
                }
            }
        } catch (SocketException ignored) {}
        return new Info(publicIp, List.copyOf(addresses));
    }
}
