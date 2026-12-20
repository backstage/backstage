import{r as T,j as e}from"./iframe-DXvAtda5.js";import{t as v,d as m,s as j,a as D,b as P}from"./utils-CboKVmdP.js";import{d as a,u as s,c as n,e as O}from"./useTable-DCt5w_yL.js";import{T as S}from"./Text-BSeK4OZF.js";import"./preload-helper-PPVm8Dsz.js";import"./TestRouter-DhTnps0R.js";import"./index-C3tlpsOn.js";import"./BUIProvider-B6pljkMO.js";import"./useObjectRef-wHoPpimG.js";import"./Virtualizer-DcICW1Xn.js";import"./useCollection-Dm2LsGlS.js";import"./CollectionBuilder-D_YEq4sd.js";import"./filterDOMProps-DzeXo6cy.js";import"./openLink-Da7g8WYq.js";import"./Hidden-DhrdMs0X.js";import"./keyboard-Bciw5Obx.js";import"./getMetaValue-D1gcLit6.js";import"./FocusScope-BhtGwrkl.js";import"./useEvent--w7VAUJn.js";import"./useFocusRing-BGrHBbr3.js";import"./I18nProvider-B8bvFX8m.js";import"./usePress-BEZxqAJw.js";import"./textSelection-BZHo5VIM.js";import"./useControlledState-CIId-_T-.js";import"./useOverlayTriggerState-C5fuY462.js";import"./utils-Bga1-uOR.js";import"./number-DcfOZPCE.js";import"./BUIRoutingProvider-Ca6igbVJ.js";import"./index-fjc1K7Qq.js";import"./Flex-BJUi2BSY.js";import"./Checkbox-DCS8Czu2.js";import"./Checkbox-_q-r-kRy.js";import"./FieldError-BqqD7s_Z.js";import"./Text-BPaQgQCS.js";import"./Form-CyPvIBBf.js";import"./useFormValidation-B1Fbz3di.js";import"./Label-BSRKOKld.js";import"./useField-DDtHILsm.js";import"./useLabel-heqvPofe.js";import"./useLabels-Dzaf_Ys2.js";import"./useToggle-C1V-qHbX.js";import"./useFormReset-TQqHPl02.js";import"./useSlot-DiqzpAU0.js";import"./useToggleState-D2avU4nR.js";import"./useHover-qlqx_1DC.js";import"./VisuallyHidden-BbC9Rn0j.js";import"./Skeleton-BGPkveEP.js";import"./VisuallyHidden-CCmlCDpa.js";import"./TablePagination-CbLhMi6c.js";import"./Select-DO9EIQm9.js";import"./Button-X6elNmXA.js";import"./useButton-DseO0ZLt.js";import"./ListBox-CkRf-gJO.js";import"./useLoadMoreSentinel-CoISrrwj.js";import"./Autocomplete-DXSYmv0j.js";import"./useLocalizedStringFormatter-BTHANRRJ.js";import"./SelectionIndicator-ONB2NM7l.js";import"./Separator-D1TuKt7w.js";import"./useListState-CiutZTKE.js";import"./Dialog-BDpfIjhz.js";import"./Heading-CniDFIIu.js";import"./animation-sOgxvxwc.js";import"./Input-DG86w_fx.js";import"./SearchField-BMNsuH7i.js";import"./useTextField-CTjoA4h6.js";import"./useFilter-r3a5ybje.js";import"./useCollectionAdapter-DPHOC--v.js";import"./Avatar-DzZHlNXh.js";import"./FieldLabel-BGNAJVSw.js";import"./FieldError-CavOPDZ0.js";import"./Popover-C-3CbPj3.js";import"./ButtonIcon-DwwYI9Zc.js";import"./Link-B-Un9k7k.js";import"./useLink-BLvgn6sc.js";import"./getNodeText-CWCmjfMu.js";import"./useHighlightSelectionDescription-DInWBOUJ.js";import"./useUpdateEffect-CgULokrt.js";import"./useHasTabbableChild-Bj83i8DH.js";import"./useGridSelectionCheckbox-DfT_-M48.js";import"./useMove-Cd9dxGAM.js";const nt={title:"Backstage UI/Table/visual",...v},d={render:()=>{const l=[{id:"name",label:"Band name",isRowHeader:!0,cell:t=>e.jsx(O,{name:t.name,src:t.image,href:t.website})},{id:"genre",label:"Genre",cell:t=>e.jsx(n,{title:t.genre})},{id:"yearFormed",label:"Year formed",cell:t=>e.jsx(n,{title:t.yearFormed.toString()})},{id:"albums",label:"Albums",cell:t=>e.jsx(n,{title:t.albums.toString()})}],{tableProps:i}=s({mode:"complete",getData:()=>D,paginationOptions:{pageSize:5}});return e.jsx(a,{columnConfig:l,...i})}},p={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"type",label:"Type",cell:t=>e.jsx(n,{title:t.type})}],{tableProps:i}=s({mode:"complete",getData:()=>[],paginationOptions:{pageSize:5}});return e.jsx(a,{columnConfig:l,...i,emptyState:e.jsx("div",{children:"No data available"})})}},u={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:i=>e.jsx(n,{title:i.name})},{id:"owner",label:"Owner of the component or service in the organization",defaultWidth:120,cell:i=>e.jsx(n,{title:i.owner.name})},{id:"type",label:"Type",cell:i=>e.jsx(n,{title:i.type})}];return e.jsx(a,{columnConfig:l,data:m.slice(0,10),pagination:{type:"none"}})}},g={render:()=>{const[l,i]=T.useState(new Set),{tableProps:t}=s({mode:"complete",getData:()=>P,paginationOptions:{pageSize:10}});return e.jsx(a,{...t,columnConfig:j,selection:{mode:"multiple",behavior:"toggle",selected:l,onSelectionChange:i},rowConfig:{getIsDisabled:c=>c.id===2}})}},N=[{id:1,name:"Authentication Service",description:"Handles user login and session management",type:"service",owner:"Platform Team"},{id:2,name:"A very long component name that should be truncated when it exceeds the available column width",description:"This is also a very long description that demonstrates text truncation behavior in the table cells",type:"library",owner:"Frontend Team"},{id:3,name:"API Gateway",description:"Routes and validates API requests",type:"service",owner:"Backend Team"}],b={render:()=>{const[l,i]=T.useState(new Set(["1","3"])),[t,c]=T.useState({column:"name",direction:"ascending"}),o=[{id:"name",label:"Name",isRowHeader:!0,isSortable:!0,cell:r=>e.jsx(n,{title:r.name,description:r.description})},{id:"type",label:"Type",isSortable:!0,cell:r=>e.jsx(n,{title:r.type,leadingIcon:e.jsx("span",{style:{fontSize:"16px"},children:"📦"})})},{id:"owner",label:"Owner",cell:r=>e.jsx(n,{title:r.owner,href:"#"})}];return e.jsx(a,{columnConfig:o,data:N,pagination:{type:"none"},selection:{mode:"multiple",behavior:"toggle",selected:l,onSelectionChange:i},sort:{descriptor:t,onSortChange:r=>c({column:String(r.column),direction:r.direction})}})}},x={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:i=>e.jsx(n,{title:i.name})},{id:"type",label:"Type",cell:i=>e.jsx(n,{title:i.type})}];return e.jsx(a,{columnConfig:l,data:void 0,isPending:!0,pagination:{type:"none"}})}},f={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:i=>e.jsx(n,{title:i.name})},{id:"type",label:"Type",cell:i=>e.jsx(n,{title:i.type})}];return e.jsx(a,{columnConfig:l,data:void 0,error:new Error("Failed to fetch data from the server"),pagination:{type:"none"}})}},y={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:i=>e.jsx(n,{title:i.name})},{id:"owner",label:"Owner",cell:i=>e.jsx(n,{title:i.owner.name})},{id:"type",label:"Type",cell:i=>e.jsx(n,{title:i.type})}];return e.jsx(a,{columnConfig:l,data:m.slice(0,5),isStale:!0,pagination:{type:"none"}})}},h={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"owner",label:"Owner",cell:t=>e.jsx(n,{title:t.owner.name})},{id:"type",label:"Type",cell:t=>e.jsx(n,{title:t.type})}],{tableProps:i}=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:3,pageSizeOptions:[{label:"2 per page",value:2},{label:"3 per page",value:3},{label:"5 per page",value:5},{label:"7 per page",value:7}],onPageSizeChange:t=>{console.log("Page size changed to:",t)},onNextPage:()=>{console.log("Navigated to next page")},onPreviousPage:()=>{console.log("Navigated to previous page")}}});return e.jsx(a,{columnConfig:l,...i})}},w={render:()=>{const l=[{id:"name",label:"Name",isRowHeader:!0,width:160,isSortable:!0,cell:t=>e.jsx(n,{title:t.name})},{id:"lifecycle",label:"Lifecycle",width:92,isSortable:!0,cell:t=>e.jsx(n,{title:t.lifecycle})},{id:"owner",label:"Owner team",width:110,isSortable:!0,cell:t=>e.jsx(n,{title:t.owner.name})},{id:"type",label:"Type",width:72,cell:t=>e.jsx(n,{title:t.type})},{id:"description",label:"A very long column title that is expected to be truncated",width:200,isSortable:!0,cell:t=>e.jsx(n,{title:t.description})}],{tableProps:i}=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}});return e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:16},children:[e.jsx(S,{children:"Fixed-width table with sortable columns. Titles that fit their column stay fully visible, even when the space is only just enough, because the sort indicator only takes up space while the column header is hovered, focused, or sorted. Only the overly long title is truncated."}),e.jsx("div",{style:{width:630},children:e.jsx(a,{columnConfig:l,...i})})]})}},C={render:()=>{const l=[{id:"name",label:"Name (3fr)",isRowHeader:!0,width:"3fr",cell:o=>e.jsx(n,{title:o.name,description:o.description})},{id:"owner",label:"Owner (2fr)",width:"2fr",cell:o=>e.jsx(n,{title:o.owner.name})},{id:"type",label:"Type (1fr)",width:"1fr",cell:o=>e.jsx(n,{title:o.type})},{id:"lifecycle",label:"Lifecycle (1fr)",width:"1fr",cell:o=>e.jsx(n,{title:o.lifecycle})}],i=[{id:"name",label:"Name (3fr, min 200px)",isRowHeader:!0,defaultWidth:"3fr",minWidth:200,cell:o=>e.jsx(n,{title:o.name,description:o.description})},{id:"owner",label:"Owner (2fr, 120–300px)",defaultWidth:"2fr",minWidth:120,maxWidth:300,cell:o=>e.jsx(n,{title:o.owner.name})},{id:"type",label:"Type (1fr, 80–150px)",defaultWidth:"1fr",minWidth:80,maxWidth:150,cell:o=>e.jsx(n,{title:o.type})},{id:"lifecycle",label:"Lifecycle (1fr, 80–150px)",defaultWidth:"1fr",minWidth:80,maxWidth:150,cell:o=>e.jsx(n,{title:o.lifecycle})}],t=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}}),c=s({mode:"complete",getData:()=>m,paginationOptions:{pageSize:5}});return e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:32},children:[e.jsxs("div",{children:[e.jsx(S,{variant:"body-large",color:"secondary",children:"Fixed ratios with width — columns keep their proportions"}),e.jsx(a,{columnConfig:l,...t.tableProps})]}),e.jsxs("div",{children:[e.jsx(S,{variant:"body-large",color:"secondary",children:"Default widths with pixel min/max constraints"}),e.jsx(a,{columnConfig:i,...c.tableProps})]})]})}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`{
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
