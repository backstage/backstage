import{j as e,B as n,r as m,p as h}from"./iframe-BlsQALJt.js";import{G as t,a}from"./Grid-DERuQUVZ.js";import{F as d}from"./Flex-B3qXtMkf.js";import"./preload-helper-PPVm8Dsz.js";const i=h.meta({title:"Backstage UI/Grid",component:t,args:{children:null}}),s=()=>e.jsx(n,{style:{background:"#eaf2fd",borderRadius:"4px",boxShadow:"0 0 0 1px #2563eb",height:"64px",backgroundImage:'url("data:image/svg+xml,%3Csvg%20width%3D%226%22%20height%3D%226%22%20viewBox%3D%220%200%206%206%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22%232563eb%22%20fill-opacity%3D%220.3%22%20fill-rule%3D%22evenodd%22%3E%3Cpath%20d%3D%22M5%200h1L0%206V5zM6%205v1H5z%22/%3E%3C/g%3E%3C/svg%3E")'},children:null}),l=i.story({args:{children:e.jsxs(e.Fragment,{children:[e.jsx(s,{}),e.jsx(s,{}),e.jsx(s,{})]})}}),o=i.story({args:{...l.input.args,gap:"64px"}}),g=i.story({args:{columns:"12"},render:r=>e.jsx(d,{gap:"4",direction:"column",children:Array.from({length:11},(G,x)=>m.createElement(t,{...r,key:x},e.jsx(a,{colSpan:String(x+1),children:e.jsx(s,{})}),e.jsx(a,{colSpan:String(11-x),children:e.jsx(s,{})})))})}),c=i.story({args:{columns:"12"},render:r=>e.jsxs(t,{...r,columns:"3",children:[e.jsx(a,{colSpan:"1",rowSpan:"2",children:e.jsx(n,{style:{height:"100%",background:"#eaf2fd",borderRadius:"4px",boxShadow:"0 0 0 1px #2563eb",backgroundImage:'url("data:image/svg+xml,%3Csvg%20width%3D%226%22%20height%3D%226%22%20viewBox%3D%220%200%206%206%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22%232563eb%22%20fill-opacity%3D%220.3%22%20fill-rule%3D%22evenodd%22%3E%3Cpath%20d%3D%22M5%200h1L0%206V5zM6%205v1H5z%22/%3E%3C/g%3E%3C/svg%3E")'},children:null})}),e.jsx(a,{colSpan:"2",children:e.jsx(s,{})}),e.jsx(a,{colSpan:"2",children:e.jsx(s,{})})]})}),p=i.story({args:{px:"6",py:"4"},render:r=>e.jsxs(d,{direction:"column",children:[e.jsxs(d,{style:{flexWrap:"wrap"},children:[e.jsx(t,{...r,bg:"neutral",children:"Neutral (level 1)"}),e.jsx(n,{bg:"neutral",children:e.jsx(t,{...r,bg:"neutral",children:"Neutral (level 2)"})}),e.jsx(n,{bg:"neutral",children:e.jsx(n,{bg:"neutral",children:e.jsx(t,{...r,bg:"neutral",children:"Neutral (level 3)"})})}),e.jsx(t,{...r,bg:"danger",children:"Danger"}),e.jsx(t,{...r,bg:"warning",children:"Warning"}),e.jsx(t,{...r,bg:"success",children:"Success"})]}),e.jsxs(d,{style:{flexWrap:"wrap"},children:[e.jsx(t,{...r,children:e.jsx(a,{bg:"neutral",style:{padding:"4px"},children:"Neutral (level 1)"})}),e.jsx(n,{bg:"neutral",children:e.jsx(t,{...r,children:e.jsx(a,{bg:"neutral",style:{padding:"4px"},children:"Neutral (level 2)"})})}),e.jsx(n,{bg:"neutral",children:e.jsx(n,{bg:"neutral",children:e.jsx(t,{...r,children:e.jsx(a,{bg:"neutral",style:{padding:"4px"},children:"Neutral (level 3)"})})})}),e.jsx(t,{...r,children:e.jsx(a,{bg:"danger",style:{padding:"4px"},children:"Danger"})}),e.jsx(t,{...r,children:e.jsx(a,{bg:"warning",style:{padding:"4px"},children:"Warning"})}),e.jsx(t,{...r,children:e.jsx(a,{bg:"success",style:{padding:"4px"},children:"Success"})})]})]})}),u=i.story({args:{px:"6",py:"4",columns:"2",gap:"4"},render:r=>e.jsxs(d,{direction:"column",children:[e.jsx("div",{style:{maxWidth:"600px",marginBottom:"16px"},children:"Grid is a layout primitive and is transparent to the bg system by default. Only an explicit bg prop establishes a new bg level. Nested grids without a bg prop inherit the parent context unchanged."}),e.jsxs(t,{...r,bg:"neutral",children:[e.jsx(a,{children:"Neutral 1 (Grid)"}),e.jsx(a,{children:e.jsxs(t,{...r,bg:"neutral",children:[e.jsx(a,{children:"Nested: neutral-2 (auto-incremented)"}),e.jsx(a,{children:"Nested: neutral-2 (auto-incremented)"})]})})]})]})});l.input.parameters={...l.input.parameters,docs:{...l.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: <>
        <FakeBox />
        <FakeBox />
        <FakeBox />
      </>
  }
})`,...l.input.parameters?.docs?.source}}};o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args,
    gap: '64px'
  }
})`,...o.input.parameters?.docs?.source}}};g.input.parameters={...g.input.parameters,docs:{...g.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    columns: '12'
  },
  render: args => <Flex gap="4" direction="column">
      {Array.from({
      length: 11
    }, (_, i) => <Grid {...args} key={i}>
          <GridItem colSpan={String(i + 1) as GridItemProps['colSpan']}>
            <FakeBox />
          </GridItem>
          <GridItem colSpan={String(11 - i) as GridItemProps['colSpan']}>
            <FakeBox />
          </GridItem>
        </Grid>)}
    </Flex>
})`,...g.input.parameters?.docs?.source}}};c.input.parameters={...c.input.parameters,docs:{...c.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    columns: '12'
  },
  render: args => <Grid {...args} columns="3">
      <GridItem colSpan="1" rowSpan="2">
        <Box style={{
        height: '100%',
        background: '#eaf2fd',
        borderRadius: '4px',
        boxShadow: '0 0 0 1px #2563eb',
        backgroundImage: 'url("data:image/svg+xml,%3Csvg%20width%3D%226%22%20height%3D%226%22%20viewBox%3D%220%200%206%206%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22%232563eb%22%20fill-opacity%3D%220.3%22%20fill-rule%3D%22evenodd%22%3E%3Cpath%20d%3D%22M5%200h1L0%206V5zM6%205v1H5z%22/%3E%3C/g%3E%3C/svg%3E")'
      }} children={null} />
      </GridItem>
      <GridItem colSpan="2">
        <FakeBox />
      </GridItem>
      <GridItem colSpan="2">
        <FakeBox />
      </GridItem>
    </Grid>
})`,...c.input.parameters?.docs?.source}}};p.input.parameters={...p.input.parameters,docs:{...p.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    px: '6',
    py: '4'
  },
  render: args => <Flex direction="column">
      <Flex style={{
      flexWrap: 'wrap'
    }}>
        <Grid {...args} bg="neutral">
          Neutral (level 1)
        </Grid>
        <Box bg="neutral">
          <Grid {...args} bg="neutral">
            Neutral (level 2)
          </Grid>
        </Box>
        <Box bg="neutral">
          <Box bg="neutral">
            <Grid {...args} bg="neutral">
              Neutral (level 3)
            </Grid>
          </Box>
        </Box>
        <Grid {...args} bg="danger">
          Danger
        </Grid>
        <Grid {...args} bg="warning">
          Warning
        </Grid>
        <Grid {...args} bg="success">
          Success
        </Grid>
      </Flex>
      <Flex style={{
      flexWrap: 'wrap'
    }}>
        <Grid {...args}>
          <GridItem bg="neutral" style={{
          padding: '4px'
        }}>
            Neutral (level 1)
          </GridItem>
        </Grid>
        <Box bg="neutral">
          <Grid {...args}>
            <GridItem bg="neutral" style={{
            padding: '4px'
          }}>
              Neutral (level 2)
            </GridItem>
          </Grid>
        </Box>
        <Box bg="neutral">
          <Box bg="neutral">
            <Grid {...args}>
              <GridItem bg="neutral" style={{
              padding: '4px'
            }}>
                Neutral (level 3)
              </GridItem>
            </Grid>
          </Box>
        </Box>
        <Grid {...args}>
          <GridItem bg="danger" style={{
          padding: '4px'
        }}>
            Danger
          </GridItem>
        </Grid>
        <Grid {...args}>
          <GridItem bg="warning" style={{
          padding: '4px'
        }}>
            Warning
          </GridItem>
        </Grid>
        <Grid {...args}>
          <GridItem bg="success" style={{
          padding: '4px'
        }}>
            Success
          </GridItem>
        </Grid>
      </Flex>
    </Flex>
})`,...p.input.parameters?.docs?.source}}};u.input.parameters={...u.input.parameters,docs:{...u.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    px: '6',
    py: '4',
    columns: '2',
    gap: '4'
  },
  render: args => <Flex direction="column">
      <div style={{
      maxWidth: '600px',
      marginBottom: '16px'
    }}>
        Grid is a layout primitive and is transparent to the bg system by
        default. Only an explicit bg prop establishes a new bg level. Nested
        grids without a bg prop inherit the parent context unchanged.
      </div>
      <Grid {...args} bg="neutral">
        <GridItem>Neutral 1 (Grid)</GridItem>
        <GridItem>
          <Grid {...args} bg="neutral">
            <GridItem>Nested: neutral-2 (auto-incremented)</GridItem>
            <GridItem>Nested: neutral-2 (auto-incremented)</GridItem>
          </Grid>
        </GridItem>
      </Grid>
    </Flex>
})`,...u.input.parameters?.docs?.source}}};const w=["Default","LargeGap","ColumnSizes","RowAndColumns","Backgrounds","BgNeutral"];export{p as Backgrounds,u as BgNeutral,g as ColumnSizes,l as Default,o as LargeGap,c as RowAndColumns,w as __namedExportsOrder};
