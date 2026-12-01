package com.smartrepair.part;

import com.smartrepair.common.BusinessRuleException;
import com.smartrepair.common.ConflictException;
import com.smartrepair.common.NotFoundException;
import com.smartrepair.common.PageResponse;
import com.smartrepair.part.PartDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PartService {
    private final PartRepository parts;

    @Transactional(readOnly = true)
    public PageResponse<PartDto> search(String search, Boolean active, int page, int size) {
        String pattern = search == null || search.isBlank() ? null : "%" + search.trim().toLowerCase() + "%";
        var pageable = PageRequest.of(page, Math.min(size, 100), Sort.by("name"));
        return PageResponse.of(parts.search(pattern, active, pageable), PartDto::from);
    }

    @Transactional
    public PartDto create(SavePartRequest req) {
        if (parts.existsBySkuIgnoreCase(req.sku().trim())) {
            throw new ConflictException("Part with this SKU already exists");
        }
        Part p = new Part();
        apply(p, req);
        return PartDto.from(parts.save(p));
    }

    @Transactional
    public PartDto update(Long id, SavePartRequest req) {
        Part p = find(id);
        if (req.version() != null && !req.version().equals(p.getVersion())) {
            throw new ConflictException("Part was modified by another user, reload and try again");
        }
        if (!p.getSku().equalsIgnoreCase(req.sku().trim()) && parts.existsBySkuIgnoreCase(req.sku().trim())) {
            throw new ConflictException("Part with this SKU already exists");
        }
        if (req.stockQuantity() < p.getReservedQuantity()) {
            throw new BusinessRuleException("Stock cannot be lower than reserved quantity (" + p.getReservedQuantity() + ")");
        }
        apply(p, req);
        return PartDto.from(p);
    }

    @Transactional
    public void deactivate(Long id) {
        Part p = find(id);
        if (p.getReservedQuantity() > 0) {
            throw new ConflictException("Part is reserved for approved repairs and cannot be deactivated");
        }
        p.setActive(false);
    }

    @Transactional
    public PartDto activate(Long id) {
        Part p = find(id);
        p.setActive(true);
        return PartDto.from(p);
    }

    public Part find(Long id) {
        return parts.findById(id).orElseThrow(() -> new NotFoundException("Part not found"));
    }

    private static void apply(Part p, SavePartRequest req) {
        p.setSku(req.sku().trim().toUpperCase());
        p.setName(req.name().trim());
        p.setCompatibleWith(req.compatibleWith());
        p.setUnitPrice(req.unitPrice());
        p.setStockQuantity(req.stockQuantity());
    }
}
