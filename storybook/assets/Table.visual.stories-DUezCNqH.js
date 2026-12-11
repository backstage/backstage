import{r as T,j as e}from"./iframe-DxMl12f0.js";import{t as v,d as m,s as j,a as D,b as P}from"./utils-BcmW8fE8.js";import{d as o,u as s,c as n,e as O}from"./useTable-C26ixKNa.js";import{T as S}from"./Text-D_4MEUff.js";import"./preload-helper-PPVm8Dsz.js";import"./TestRouter-BPry15am.js";import"./index-nzz-P8v-.js";import"./BUIProvider-CODZF7Gz.js";import"./useObjectRef-DkL9ubw7.js";import"./Virtualizer-CXzPUS3S.js";import"./useCollection-wUfEKc5z.js";import"./useFocusRing-BUeBOB9T.js";import"./Hidden-CNVj1O9n.js";import"./keyboard-CnDC_pr8.js";import"./getMetaValue-0DfvLMPS.js";import"./FocusScope-Dds1KH0H.js";import"./useEvent-B7TG6soD.js";import"./I18nProvider-UDqz1BBj.js";import"./usePress-DgtfUK3u.js";import"./textSelection-BT0jY6mz.js";import"./useControlledState-CB_Dp0WN.js";import"./useOverlayTriggerState-DjuoS1Pd.js";import"./utils-3NL5k6MD.js";import"./number-LN-ZkhTW.js";import"./BUIRoutingProvider-ClKwZ-8A.js";import"./index-B_F3XhPU.js";import"./Flex-CKdmOZPk.js";import"./Checkbox-CUB7F81B.js";import"./Checkbox-OTT6Y_kb.js";import"./FieldError-DOD1FWzb.js";import"./Text-Die52xPO.js";import"./Form-pdnkPNCy.js";import"./useFormValidation-BWh7_wQn.js";import"./Label-DO3oNf8-.js";import"./useField-Dsdiaa5J.js";import"./useLabel-BboIV_hU.js";import"./useLabels-zLztKJui.js";import"./useToggle-DxpYHuA0.js";import"./useFormReset-DfraqcsO.js";import"./useSlot-C4V3wBRe.js";import"./useToggleState-DdhY2BUA.js";import"./useHover-9R4RWvxN.js";import"./VisuallyHidden-CkIztYT8.js";import"./Skeleton-CC6wLH-r.js";import"./VisuallyHidden-DXzQ0lpB.js";import"./TablePagination-DqCQTTFQ.js";import"./Select-Dle1J94I.js";import"./Button-sP6EbfUV.js";import"./useButton-qEEs7uYK.js";import"./ListBox-C7NW3VwU.js";import"./useLoadMoreSentinel-CXQLMeRD.js";import"./Autocomplete-DfvYa7ls.js";import"./useLocalizedStringFormatter-BptuCW3L.js";import"./SelectionIndicator-nrV6M_Wd.js";import"./useListState-DvAGH91H.js";import"./Dialog-DQBcMw1-.js";import"./Heading-nNja1oqE.js";import"./animation-C2Y7bT54.js";import"./Input-Dhy4GcVV.js";import"./SearchField-DeCQnpGL.js";import"./useTextField-CbfIhMM7.js";import"./useFilter-D15kPKvR.js";import"./useCollectionAdapter-CdBW4XNI.js";import"./Avatar-CvgP19Hk.js";import"./FieldLabel-C6kVDvNe.js";import"./FieldError-BZ6bYIV-.js";import"./Popover-B8OJnpqR.js";import"./ButtonIcon-WhgPGHf-.js";import"./Link-Ckpuh0OP.js";import"./useLink-amxKkkhK.js";import"./getNodeText-DZv6kL1R.js";import"./useHighlightSelectionDescription-0w30IJEx.js";import"./useUpdateEffect-C-TYr7YE.js";import"./useHasTabbableChild-C6vD61y3.js";import"./useGridSelectionCheckbox-Dds2hXbp.js";import"./useMove-D3XDB2es.js";const Xe={title:"Backstage UI/Table/visual",...v},d={render:()=>{const i=[{id:"name",label:"Band name",isRowHeader:!0,cell:t=>e.jsx(O,{name:t.name,src:t.image,href:t.website})},{id:"genre",label:"Genre",cell:t=>e.jsx(n,{title:t.genre})},{id:"yearFormed",label:"Year formed",cell:t=>e.jsx(n,{title:t.yearFormed.toString()})},{id:"albums",label:"Albums",cell:t=>e.jsx(n,{title:t.albums.toString()})}],{tableProps:l}=s({mode:"complete",getData:()=>D,paginationOptions:{pageSize:5}});return e.jsx(o,{columnConfig:i,...l})}},p={render:()=>{const i=[{id:"name",label:"Name",isRowHeader:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"type",label:"Type",cell:t=>e.jsx(n,{title:t.type})}],{tableProps:l}=s({mode:"complete",getData:()=>[],paginationOptions:{pageSize:5}});return e.jsx(o,{columnConfig:i,...l,emptyState:e.jsx("div",{children:"No data available"})})}},u={render:()=>{const i=[{id:"name",label:"Name",isRowHeader:!0,cell:l=>e.jsx(n,{title:l.name})},{id:"owner",label:"Owner of the component or service in the organization",defaultWidth:120,cell:l=>e.jsx(n,{title:l.owner.name})},{id:"type",label:"Type",cell:l=>e.jsx(n,{title:l.type})}];return e.jsx(o,{columnConfig:i,data:m.slice(0,10),pagination:{type:"none"}})}},g={render:()=>{const[i,l]=T.useState(new Set),{tableProps:t}=s({mode:"complete",getData:()=>P,paginationOptions:{pageSize:10}});return e.jsx(o,{...t,columnConfig:j,selection:{mode:"multiple",behavior:"toggle",selected:i,onSelectionChange:l},rowConfig:{getIsDisabled:c=>c.id===2}})}},N=[{id:1,name:"Authentication Service",description:"Handles user login and session management",type:"service",owner:"Platform Team"},{id:2,name:"A very long component name that should be truncated when it exceeds the available column width",description:"This is also a very long description that demonstrates text truncation behavior in the table cells",type:"library",owner:"Frontend Team"},{id:3,name:"API Gateway",description:"Routes and validates API requests",type:"service",owner:"Backend Team"}],b={render:()=>{const[i,l]=T.useState(new Set(["1","3"])),[t,c]=T.useState({column:"name",direction:"ascending"}),a=[{id:"name",label:"Name",isRowHeader:!0,isSortable:!0,cell:r=>e.jsx(n,{title:r.name,description:r.description})},{id:"type",label:"Type",isSortable:!0,cell:r=>e.jsx(n,{title:r.type,leadingIcon:e.jsx("span",{style:{fontSize:"16px"},children:"📦"})})},{id:"owner",label:"Owner",cell:r=>e.jsx(n,{title:r.owner,href:"#"})}];return e.jsx(o,{columnConfig:a,data:N,pagination:{type:"none"},selection:{mode:"multiple",behavior:"toggle",selected:i,onSelectionChange:l},sort:{descriptor:t,onSortChange:r=>c({column:String(r.column),direction:r.direction})}})}},x={render:()=>{const i=[{id:"name",label:"Name",isRowHeader:!0,cell:l=>e.jsx(n,{title:l.name})},{id:"type",label:"Type",cell:l=>e.jsx(n,{title:l.type})}];return e.jsx(o,{columnConfig:i,data:void 0,isPending:!0,pagination:{type:"none"}})}},f={render:()=>{const i=[{id:"name",label:"Name",isRowHeader:!0,cell:l=>e.jsx(n,{title:l.name})},{id:"type",label:"Type",cell:l=>e.jsx(n,{title:l.type})}];return e.jsx(o,{columnConfig:i,data:void 0,error:new Error("Failed to fetch data from the server"),pagination:{type:"none"}})}},y={render:()=>{const i=[{id:"name",label:"Name",isRowHeader:!0,cell:l=>e.jsx(n,{title:l.name})},{id:"owner",label:"Owner",cell:l=>e.jsx(n,{title:l.owner.name})},{id:"type",label:"Type",cell:l=>e.jsx(n,{title:l.type})}];return e.jsx(o,{columnConfig:i,data:m.slice(0,5),isStale:!0,pagination:{type:"none"}})}},h={render:()=>{const i=[{id:"name",label:"Name",isRowHeader:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"owner",label:"Owner",cell:t=>e.jsx(n,{title:t.owner.name})},{id:"type",label:"Type",cell:t=>e.jsx(n,{title:t.type})}],{tableProps:l}=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:3,pageSizeOptions:[{label:"2 per page",value:2},{label:"3 per page",value:3},{label:"5 per page",value:5},{label:"7 per page",value:7}],onPageSizeChange:t=>{console.log("Page size changed to:",t)},onNextPage:()=>{console.log("Navigated to next page")},onPreviousPage:()=>{console.log("Navigated to previous page")}}});return e.jsx(o,{columnConfig:i,...l})}},w={render:()=>{const i=[{id:"name",label:"Name",isRowHeader:!0,width:160,isSortable:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"lifecycle",label:"Lifecycle",width:92,isSortable:!0,cell:t=>e.jsx(n,{title:t.lifecycle})},{id:"owner",label:"Owner team",width:110,isSortable:!0,cell:t=>e.jsx(n,{title:t.owner.name})},{id:"type",label:"Type",width:72,cell:t=>e.jsx(n,{title:t.type})},{id:"description",label:"A very long column title that is expected to be truncated",width:200,isSortable:!0,cell:t=>e.jsx(n,{title:t.description})}],{tableProps:l}=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}});return e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:16},children:[e.jsx(S,{children:"Fixed-width table with sortable columns. Titles that fit their column stay fully visible, even when the space is only just enough, because the sort indicator only takes up space while the column header is hovered, focused, or sorted. Only the overly long title is truncated."}),e.jsx("div",{style:{width:630},children:e.jsx(o,{columnConfig:i,...l})})]})}},C={render:()=>{const i=[{id:"name",label:"Name (3fr)",isRowHeader:!0,width:"3fr",cell:a=>e.jsx(n,{title:a.name,description:a.description})},{id:"owner",label:"Owner (2fr)",width:"2fr",cell:a=>e.jsx(n,{title:a.owner.name})},{id:"type",label:"Type (1fr)",width:"1fr",cell:a=>e.jsx(n,{title:a.type})},{id:"lifecycle",label:"Lifecycle (1fr)",width:"1fr",cell:a=>e.jsx(n,{title:a.lifecycle})}],l=[{id:"name",label:"Name (3fr, min 200px)",isRowHeader:!0,defaultWidth:"3fr",minWidth:200,cell:a=>e.jsx(n,{title:a.name,description:a.description})},{id:"owner",label:"Owner (2fr, 120–300px)",defaultWidth:"2fr",minWidth:120,maxWidth:300,cell:a=>e.jsx(n,{title:a.owner.name})},{id:"type",label:"Type (1fr, 80–150px)",defaultWidth:"1fr",minWidth:80,maxWidth:150,cell:a=>e.jsx(n,{title:a.type})},{id:"lifecycle",label:"Lifecycle (1fr, 80–150px)",defaultWidth:"1fr",minWidth:80,maxWidth:150,cell:a=>e.jsx(n,{title:a.lifecycle})}],t=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}}),c=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}});return e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:32},children:[e.jsxs("div",{children:[e.jsx(S,{variant:"body-large",color:"secondary",children:"Fixed ratios with width — columns keep their proportions"}),e.jsx(o,{columnConfig:i,...t.tableProps})]}),e.jsxs("div",{children:[e.jsx(S,{variant:"body-large",color:"secondary",children:"Default widths with pixel min/max constraints"}),e.jsx(o,{columnConfig:l,...c.tableProps})]})]})}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
  render: () => {
    const columns: ColumnConfig<Data4Item>[] = [{
      id: 'name',
      label: 'Band name',
      isRowHeader: true,
      cell: item => <CellProfile name={item.name} src={item.image} href={item.website} />
    }, {
      id: 'genre',
      label: 'Genre',
      cell: item => <CellText title={item.genre} />
    }, {
      id: 'yearFormed',
      label: 'Year formed',
      cell: item => <CellText title={item.yearFormed.toString()} />
    }, {
      id: 'albums',
      label: 'Albums',
      cell: item => <CellText title={item.albums.toString()} />
    }];
    const {
      tableProps
    } = useTable({
      mode: 'complete',
      getData: () => data4,
      paginationOptions: {
        pageSize: 5
      }
    });
    return <Table columnConfig={columns} {...tableProps} />;
  }
}`,...d.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: () => {
    const columns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      cell: item => <CellText title={item.name} />
    }, {
      id: 'type',
      label: 'Type',
      cell: item => <CellText title={item.type} />
    }];
    const {
      tableProps
    } = useTable({
      mode: 'complete',
      getData: () => [],
      paginationOptions: {
        pageSize: 5
      }
    });
    return <Table columnConfig={columns} {...tableProps} emptyState={<div>No data available</div>} />;
  }
}`,...p.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  render: () => {
    const columns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      cell: item => <CellText title={item.name} />
    }, {
      id: 'owner',
      label: 'Owner of the component or service in the organization',
      defaultWidth: 120,
      cell: item => <CellText title={item.owner.name} />
    }, {
      id: 'type',
      label: 'Type',
      cell: item => <CellText title={item.type} />
    }];
    return <Table columnConfig={columns} data={data1.slice(0, 10)} pagination={{
      type: 'none'
    }} />;
  }
}`,...u.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  render: () => {
    const [selected, setSelected] = useState<Set<string | number> | 'all'>(new Set());
    const {
      tableProps
    } = useTable({
      mode: 'complete',
      getData: () => selectionData,
      paginationOptions: {
        pageSize: 10
      }
    });
    return <Table {...tableProps} columnConfig={selectionColumns} selection={{
      mode: 'multiple',
      behavior: 'toggle',
      selected,
      onSelectionChange: setSelected
    }} rowConfig={{
      getIsDisabled: item => item.id === 2
    }} />;
  }
}`,...g.parameters?.docs?.source}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  render: () => {
    const [selected, setSelected] = useState<Set<string | number> | 'all'>(new Set(['1', '3']));
    const [sortDescriptor, setSortDescriptor] = useState<{
      column: string;
      direction: 'ascending' | 'descending';
    }>({
      column: 'name',
      direction: 'ascending'
    });
    const columns: ColumnConfig<CellTextVariantsItem>[] = [{
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      isSortable: true,
      cell: item => <CellText title={item.name} description={item.description} />
    }, {
      id: 'type',
      label: 'Type',
      isSortable: true,
      cell: item => <CellText title={item.type} leadingIcon={<span style={{
        fontSize: '16px'
      }}>📦</span>} />
    }, {
      id: 'owner',
      label: 'Owner',
      cell: item => <CellText title={item.owner} href="#" />
    }];
    return <Table columnConfig={columns} data={cellTextVariantsData} pagination={{
      type: 'none'
    }} selection={{
      mode: 'multiple',
      behavior: 'toggle',
      selected,
      onSelectionChange: setSelected
    }} sort={{
      descriptor: sortDescriptor,
      onSortChange: descriptor => setSortDescriptor({
        column: String(descriptor.column),
        direction: descriptor.direction
      })
    }} />;
  }
}`,...b.parameters?.docs?.source}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: () => {
    const columns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      cell: item => <CellText title={item.name} />
    }, {
      id: 'type',
      label: 'Type',
      cell: item => <CellText title={item.type} />
    }];
    return <Table columnConfig={columns} data={undefined} isPending pagination={{
      type: 'none'
    }} />;
  }
}`,...x.parameters?.docs?.source}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  render: () => {
    const columns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      cell: item => <CellText title={item.name} />
    }, {
      id: 'type',
      label: 'Type',
      cell: item => <CellText title={item.type} />
    }];
    return <Table columnConfig={columns} data={undefined} error={new Error('Failed to fetch data from the server')} pagination={{
      type: 'none'
    }} />;
  }
}`,...f.parameters?.docs?.source}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => {
    const columns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      cell: item => <CellText title={item.name} />
    }, {
      id: 'owner',
      label: 'Owner',
      cell: item => <CellText title={item.owner.name} />
    }, {
      id: 'type',
      label: 'Type',
      cell: item => <CellText title={item.type} />
    }];
    return <Table columnConfig={columns} data={data1.slice(0, 5)} isStale={true} pagination={{
      type: 'none'
    }} />;
  }
}`,...y.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: () => {
    const columns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      cell: item => <CellText title={item.name} />
    }, {
      id: 'owner',
      label: 'Owner',
      cell: item => <CellText title={item.owner.name} />
    }, {
      id: 'type',
      label: 'Type',
      cell: item => <CellText title={item.type} />
    }];
    const {
      tableProps
    } = useTable({
      mode: 'complete',
      getData: () => data1,
      paginationOptions: {
        pageSize: 3,
        pageSizeOptions: [{
          label: '2 per page',
          value: 2
        }, {
          label: '3 per page',
          value: 3
        }, {
          label: '5 per page',
          value: 5
        }, {
          label: '7 per page',
          value: 7
        }],
        onPageSizeChange: size => {
          console.log('Page size changed to:', size);
        },
        onNextPage: () => {
          console.log('Navigated to next page');
        },
        onPreviousPage: () => {
          console.log('Navigated to previous page');
        }
      }
    });
    return <Table columnConfig={columns} {...tableProps} />;
  }
}`,...h.parameters?.docs?.source}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: () => {
    const columns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name',
      isRowHeader: true,
      width: 160,
      isSortable: true,
      cell: item => <CellText title={item.name} />
    }, {
      id: 'lifecycle',
      label: 'Lifecycle',
      width: 92,
      isSortable: true,
      cell: item => <CellText title={item.lifecycle} />
    }, {
      id: 'owner',
      label: 'Owner team',
      width: 110,
      isSortable: true,
      cell: item => <CellText title={item.owner.name} />
    }, {
      id: 'type',
      label: 'Type',
      width: 72,
      cell: item => <CellText title={item.type} />
    }, {
      id: 'description',
      label: 'A very long column title that is expected to be truncated',
      width: 200,
      isSortable: true,
      cell: item => <CellText title={item.description} />
    }];
    const {
      tableProps
    } = useTable({
      mode: 'complete',
      getData: () => data1,
      paginationOptions: {
        pageSize: 5
      }
    });
    return <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 16
    }}>
        <Text>
          Fixed-width table with sortable columns. Titles that fit their column
          stay fully visible, even when the space is only just enough, because
          the sort indicator only takes up space while the column header is
          hovered, focused, or sorted. Only the overly long title is truncated.
        </Text>
        <div style={{
        width: 630
      }}>
          <Table columnConfig={columns} {...tableProps} />
        </div>
      </div>;
  }
}`,...w.parameters?.docs?.source}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: () => {
    const fixedColumns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name (3fr)',
      isRowHeader: true,
      width: '3fr',
      cell: item => <CellText title={item.name} description={item.description} />
    }, {
      id: 'owner',
      label: 'Owner (2fr)',
      width: '2fr',
      cell: item => <CellText title={item.owner.name} />
    }, {
      id: 'type',
      label: 'Type (1fr)',
      width: '1fr',
      cell: item => <CellText title={item.type} />
    }, {
      id: 'lifecycle',
      label: 'Lifecycle (1fr)',
      width: '1fr',
      cell: item => <CellText title={item.lifecycle} />
    }];
    const constrainedColumns: ColumnConfig<Data1Item>[] = [{
      id: 'name',
      label: 'Name (3fr, min 200px)',
      isRowHeader: true,
      defaultWidth: '3fr',
      minWidth: 200,
      cell: item => <CellText title={item.name} description={item.description} />
    }, {
      id: 'owner',
      label: 'Owner (2fr, 120–300px)',
      defaultWidth: '2fr',
      minWidth: 120,
      maxWidth: 300,
      cell: item => <CellText title={item.owner.name} />
    }, {
      id: 'type',
      label: 'Type (1fr, 80–150px)',
      defaultWidth: '1fr',
      minWidth: 80,
      maxWidth: 150,
      cell: item => <CellText title={item.type} />
    }, {
      id: 'lifecycle',
      label: 'Lifecycle (1fr, 80–150px)',
      defaultWidth: '1fr',
      minWidth: 80,
      maxWidth: 150,
      cell: item => <CellText title={item.lifecycle} />
    }];
    const fixed = useTable({
      mode: 'complete',
      getData: () => data1,
      paginationOptions: {
        pageSize: 5
      }
    });
    const constrained = useTable({
      mode: 'complete',
      getData: () => data1,
      paginationOptions: {
        pageSize: 5
      }
    });
    return <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 32
    }}>
        <div>
          <Text variant="body-large" color="secondary">
            Fixed ratios with width — columns keep their proportions
          </Text>
          <Table columnConfig={fixedColumns} {...fixed.tableProps} />
        </div>
        <div>
          <Text variant="body-large" color="secondary">
            Default widths with pixel min/max constraints
          </Text>
          <Table columnConfig={constrainedColumns} {...constrained.tableProps} />
        </div>
      </div>;
  }
}`,...C.parameters?.docs?.source}}};const Ze=["ProfileCells","EmptyState","NoPagination","SelectionWithDisabledRows","CellTextVariants","LoadingState","ErrorState","StaleState","CustomPageSizeOptions","ColumnTitleTruncation","ColumnWidthsWithFr"];export{b as CellTextVariants,w as ColumnTitleTruncation,C as ColumnWidthsWithFr,h as CustomPageSizeOptions,p as EmptyState,f as ErrorState,x as LoadingState,u as NoPagination,d as ProfileCells,g as SelectionWithDisabledRows,y as StaleState,Ze as __namedExportsOrder,Xe as default};
