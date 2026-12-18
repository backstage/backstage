import{r as T,j as e}from"./iframe-JKEAQgqv.js";import{t as v,d as m,s as j,a as D,b as P}from"./utils-Bll9faiv.js";import{d as a,u as s,c as n,e as O}from"./useTable-COEW51HS.js";import{T as S}from"./Text-Dmog7C75.js";import"./preload-helper-PPVm8Dsz.js";import"./TestRouter-BhdGY1yu.js";import"./index-H8_hJWT6.js";import"./BUIProvider-Bx2LSctB.js";import"./useObjectRef-CVQgzBmI.js";import"./Virtualizer-B7cKOkQn.js";import"./useCollection-PbPNiA_G.js";import"./CollectionBuilder-BIIj-two.js";import"./filterDOMProps-D3ytXdYl.js";import"./openLink-BHuhiuNo.js";import"./Hidden-hZYiuswn.js";import"./keyboard-BIKt3saE.js";import"./getMetaValue-CCmEcMF9.js";import"./FocusScope-pfJ5E8qS.js";import"./useEvent-yu4fs7K6.js";import"./useFocusRing-DwEcJWft.js";import"./I18nProvider-2GEg0x1u.js";import"./usePress-BkXN7C2q.js";import"./textSelection-o5a6Uuyp.js";import"./useControlledState-Cl2jDhHE.js";import"./useOverlayTriggerState-BUhnrOWO.js";import"./utils-CFEXL_oF.js";import"./number-Dz5LQf61.js";import"./BUIRoutingProvider-CCOoMphu.js";import"./index-CW48VUp-.js";import"./Flex-CknIJc9Z.js";import"./Checkbox-DeUXdIjc.js";import"./Checkbox-CwoB_Uwj.js";import"./FieldError-D4GRAI4b.js";import"./Text-BGViSGi6.js";import"./Form-Do7ti_K4.js";import"./useFormValidation-BZhTf37Q.js";import"./Label-CLLdin76.js";import"./useField-DM8VdVS4.js";import"./useLabel-BseNi7VN.js";import"./useLabels-ATCUyhQ7.js";import"./useToggle-rCEDl6ri.js";import"./useFormReset-CKGR-EuH.js";import"./useSlot-Bo6t_aDZ.js";import"./useToggleState-AP-uhrIR.js";import"./useHover-Yg3evMYN.js";import"./VisuallyHidden-BcA7TJRU.js";import"./Skeleton-DOyi4pVh.js";import"./VisuallyHidden-D2cjRncw.js";import"./TablePagination-rsWeTYWL.js";import"./Select-CTvOUI-0.js";import"./Button-C_eHCUOn.js";import"./useButton-cYd91GN7.js";import"./ListBox-DtmpcGRR.js";import"./useLoadMoreSentinel-CRgzbA2W.js";import"./Autocomplete-Cys9DygV.js";import"./useLocalizedStringFormatter-BbX7vCf8.js";import"./SelectionIndicator-MdTW0FWx.js";import"./Separator-BRHS_vu1.js";import"./useListState-BPwMLB7c.js";import"./Dialog-BJfDaUlJ.js";import"./Heading-BjssqSaD.js";import"./animation-C1xTAfzJ.js";import"./Input-CgifBNMi.js";import"./SearchField-DcZXyVIY.js";import"./useTextField-D9NV1u7S.js";import"./useFilter-Bg904LJB.js";import"./useCollectionAdapter-BQW5I6wN.js";import"./Avatar-DRv2Nhj3.js";import"./FieldLabel-BbIDdzLc.js";import"./FieldError-DmV3uMb5.js";import"./Popover-PEIAgOGw.js";import"./ButtonIcon-BtuvVURU.js";import"./Link-C9QaMwxK.js";import"./useLink-D8Uu7L6Y.js";import"./getNodeText-ioKoIIdM.js";import"./useHighlightSelectionDescription-z5fzDIOi.js";import"./useUpdateEffect-D2pHTqCx.js";import"./useHasTabbableChild-Bp6Lckck.js";import"./useGridSelectionCheckbox-DkM6a9Vd.js";import"./useMove-D5h-rQdj.js";const nt={title:"Backstage UI/Table/visual",...v},d={render:()=>{const l=[{id:"name",label:"Band name",isRowHeader:!0,cell:t=>e.jsx(O,{name:t.name,src:t.image,href:t.website})},{id:"genre",label:"Genre",cell:t=>e.jsx(n,{title:t.genre})},{id:"yearFormed",label:"Year formed",cell:t=>e.jsx(n,{title:t.yearFormed.toString()})},{id:"albums",label:"Albums",cell:t=>e.jsx(n,{title:t.albums.toString()})}],{tableProps:i}=s({mode:"complete",getData:()=>D,paginationOptions:{pageSize:5}});return e.jsx(a,{columnConfig:l,...i})}},p={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"type",label:"Type",cell:t=>e.jsx(n,{title:t.type})}],{tableProps:i}=s({mode:"complete",getData:()=>[],paginationOptions:{pageSize:5}});return e.jsx(a,{columnConfig:l,...i,emptyState:e.jsx("div",{children:"No data available"})})}},u={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:i=>e.jsx(n,{title:i.name})},{id:"owner",label:"Owner of the component or service in the organization",defaultWidth:120,cell:i=>e.jsx(n,{title:i.owner.name})},{id:"type",label:"Type",cell:i=>e.jsx(n,{title:i.type})}];return e.jsx(a,{columnConfig:l,data:m.slice(0,10),pagination:{type:"none"}})}},g={render:()=>{const[l,i]=T.useState(new Set),{tableProps:t}=s({mode:"complete",getData:()=>P,paginationOptions:{pageSize:10}});return e.jsx(a,{...t,columnConfig:j,selection:{mode:"multiple",behavior:"toggle",selected:l,onSelectionChange:i},rowConfig:{getIsDisabled:c=>c.id===2}})}},N=[{id:1,name:"Authentication Service",description:"Handles user login and session management",type:"service",owner:"Platform Team"},{id:2,name:"A very long component name that should be truncated when it exceeds the available column width",description:"This is also a very long description that demonstrates text truncation behavior in the table cells",type:"library",owner:"Frontend Team"},{id:3,name:"API Gateway",description:"Routes and validates API requests",type:"service",owner:"Backend Team"}],b={render:()=>{const[l,i]=T.useState(new Set(["1","3"])),[t,c]=T.useState({column:"name",direction:"ascending"}),o=[{id:"name",label:"Name",isRowHeader:!0,isSortable:!0,cell:r=>e.jsx(n,{title:r.name,description:r.description})},{id:"type",label:"Type",isSortable:!0,cell:r=>e.jsx(n,{title:r.type,leadingIcon:e.jsx("span",{style:{fontSize:"16px"},children:"📦"})})},{id:"owner",label:"Owner",cell:r=>e.jsx(n,{title:r.owner,href:"#"})}];return e.jsx(a,{columnConfig:o,data:N,pagination:{type:"none"},selection:{mode:"multiple",behavior:"toggle",selected:l,onSelectionChange:i},sort:{descriptor:t,onSortChange:r=>c({column:String(r.column),direction:r.direction})}})}},x={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:i=>e.jsx(n,{title:i.name})},{id:"type",label:"Type",cell:i=>e.jsx(n,{title:i.type})}];return e.jsx(a,{columnConfig:l,data:void 0,isPending:!0,pagination:{type:"none"}})}},f={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:i=>e.jsx(n,{title:i.name})},{id:"type",label:"Type",cell:i=>e.jsx(n,{title:i.type})}];return e.jsx(a,{columnConfig:l,data:void 0,error:new Error("Failed to fetch data from the server"),pagination:{type:"none"}})}},y={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:i=>e.jsx(n,{title:i.name})},{id:"owner",label:"Owner",cell:i=>e.jsx(n,{title:i.owner.name})},{id:"type",label:"Type",cell:i=>e.jsx(n,{title:i.type})}];return e.jsx(a,{columnConfig:l,data:m.slice(0,5),isStale:!0,pagination:{type:"none"}})}},h={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"owner",label:"Owner",cell:t=>e.jsx(n,{title:t.owner.name})},{id:"type",label:"Type",cell:t=>e.jsx(n,{title:t.type})}],{tableProps:i}=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:3,pageSizeOptions:[{label:"2 per page",value:2},{label:"3 per page",value:3},{label:"5 per page",value:5},{label:"7 per page",value:7}],onPageSizeChange:t=>{console.log("Page size changed to:",t)},onNextPage:()=>{console.log("Navigated to next page")},onPreviousPage:()=>{console.log("Navigated to previous page")}}});return e.jsx(a,{columnConfig:l,...i})}},w={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,width:160,isSortable:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"lifecycle",label:"Lifecycle",width:92,isSortable:!0,cell:t=>e.jsx(n,{title:t.lifecycle})},{id:"owner",label:"Owner team",width:110,isSortable:!0,cell:t=>e.jsx(n,{title:t.owner.name})},{id:"type",label:"Type",width:72,cell:t=>e.jsx(n,{title:t.type})},{id:"description",label:"A very long column title that is expected to be truncated",width:200,isSortable:!0,cell:t=>e.jsx(n,{title:t.description})}],{tableProps:i}=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}});return e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:16},children:[e.jsx(S,{children:"Fixed-width table with sortable columns. Titles that fit their column stay fully visible, even when the space is only just enough, because the sort indicator only takes up space while the column header is hovered, focused, or sorted. Only the overly long title is truncated."}),e.jsx("div",{style:{width:630},children:e.jsx(a,{columnConfig:l,...i})})]})}},C={render:()=>{const l=[{id:"name",label:"Name (3fr)",isRowHeader:!0,width:"3fr",cell:o=>e.jsx(n,{title:o.name,description:o.description})},{id:"owner",label:"Owner (2fr)",width:"2fr",cell:o=>e.jsx(n,{title:o.owner.name})},{id:"type",label:"Type (1fr)",width:"1fr",cell:o=>e.jsx(n,{title:o.type})},{id:"lifecycle",label:"Lifecycle (1fr)",width:"1fr",cell:o=>e.jsx(n,{title:o.lifecycle})}],i=[{id:"name",label:"Name (3fr, min 200px)",isRowHeader:!0,defaultWidth:"3fr",minWidth:200,cell:o=>e.jsx(n,{title:o.name,description:o.description})},{id:"owner",label:"Owner (2fr, 120–300px)",defaultWidth:"2fr",minWidth:120,maxWidth:300,cell:o=>e.jsx(n,{title:o.owner.name})},{id:"type",label:"Type (1fr, 80–150px)",defaultWidth:"1fr",minWidth:80,maxWidth:150,cell:o=>e.jsx(n,{title:o.type})},{id:"lifecycle",label:"Lifecycle (1fr, 80–150px)",defaultWidth:"1fr",minWidth:80,maxWidth:150,cell:o=>e.jsx(n,{title:o.lifecycle})}],t=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}}),c=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}});return e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:32},children:[e.jsxs("div",{children:[e.jsx(S,{variant:"body-large",color:"secondary",children:"Fixed ratios with width — columns keep their proportions"}),e.jsx(a,{columnConfig:l,...t.tableProps})]}),e.jsxs("div",{children:[e.jsx(S,{variant:"body-large",color:"secondary",children:"Default widths with pixel min/max constraints"}),e.jsx(a,{columnConfig:i,...c.tableProps})]})]})}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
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
}`,...C.parameters?.docs?.source}}};const it=["ProfileCells","EmptyState","NoPagination","SelectionWithDisabledRows","CellTextVariants","LoadingState","ErrorState","StaleState","CustomPageSizeOptions","ColumnTitleTruncation","ColumnWidthsWithFr"];export{b as CellTextVariants,w as ColumnTitleTruncation,C as ColumnWidthsWithFr,h as CustomPageSizeOptions,p as EmptyState,f as ErrorState,x as LoadingState,u as NoPagination,d as ProfileCells,g as SelectionWithDisabledRows,y as StaleState,it as __namedExportsOrder,nt as default};
